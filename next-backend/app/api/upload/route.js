import { NextResponse } from 'next/server'
import path from 'path'
import crypto from 'crypto'
import pdfParseModule from 'pdf-parse'
const pdfParse = typeof pdfParseModule === 'function' ? pdfParseModule : (pdfParseModule?.default || pdfParseModule)
import { verifyToken } from '../../../lib/auth.js'
import { prisma } from '../../../lib/prisma.js'
import { saveFile, deleteFile } from '../../../lib/storage.js'
import { ocrPdf } from '../../../lib/ocr.js'

export const maxDuration = 60

const MAX_FILE_SIZE = 20 * 1024 * 1024


export async function POST(request) {
  let writtenFilePath = null
  let oldFileToDelete = null

  try {
    const user = await verifyToken(request)
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 })
    }

    let formData
    try {
      formData = await request.formData()
    } catch (formErr) {
      console.error('FormData parse error:', formErr)
      return NextResponse.json(
        { message: 'Invalid form data or request encoding.' },
        { status: 400 },
      )
    }

    const file = formData.get('file')
    const caseId = formData.get('caseId')
    const title = formData.get('title')
    const caseNumber = formData.get('caseNumber')
    const court = formData.get('court')
    const judgmentDate = formData.get('date') || formData.get('judgmentDate')
    const caseType = formData.get('caseType')

    if (!file || typeof file === 'string') {
      return NextResponse.json({ message: 'A PDF file is required.' }, { status: 400 })
    }

    if (file.size === 0) {
      return NextResponse.json({ message: 'The uploaded file is empty (0 bytes).' }, { status: 400 })
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { message: `File size exceeds the 20 MB limit. (Size: ${(file.size / (1024 * 1024)).toFixed(2)} MB)` },
        { status: 400 },
      )
    }

    const originalName = file.name || 'document.pdf'
    const lowerName = originalName.toLowerCase()
    if (!lowerName.endsWith('.pdf')) {
      return NextResponse.json(
        { message: 'Invalid file extension. Only .pdf files are accepted.' },
        { status: 400 },
      )
    }

    if (file.type && file.type !== 'application/pdf') {
      return NextResponse.json(
        { message: `Invalid MIME type (${file.type}). Only application/pdf is accepted.` },
        { status: 400 },
      )
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    if (buffer.length < 5 || buffer.slice(0, 5).toString('ascii') !== '%PDF-') {
      return NextResponse.json(
        { message: 'Invalid file format: file header does not match PDF specification (%PDF-).' },
        { status: 400 },
      )
    }

    let targetCase = null

    if (caseId) {
      targetCase = await prisma.case.findFirst({
        where: { id: caseId, userId: user.id },
        include: { documents: true },
      })
      if (!targetCase) {
        return NextResponse.json(
          { message: 'Target case not found or unauthorized.' },
          { status: 404 },
        )
      }
    } else {
      if (!title || typeof title !== 'string' || !title.trim()) {
        return NextResponse.json({ message: 'Case title is required.' }, { status: 400 })
      }

      if (!caseNumber || typeof caseNumber !== 'string' || !caseNumber.trim()) {
        return NextResponse.json({ message: 'Case number is required.' }, { status: 400 })
      }

      const normalizedCaseNumber = caseNumber.trim()

      const existingCase = await prisma.case.findUnique({
        where: { caseNumber: normalizedCaseNumber },
        include: { documents: true },
      })

      if (existingCase) {
        if (existingCase.userId === user.id) {
          targetCase = existingCase
        } else {
          return NextResponse.json(
            { message: `A case with case number "${normalizedCaseNumber}" already exists.` },
            { status: 409 },
          )
        }
      }
    }

    let parsedDate = null
    if (judgmentDate) {
      const d = new Date(judgmentDate)
      if (!isNaN(d.getTime())) {
        parsedDate = d
      }
    }

    const serverFileName = `${crypto.randomUUID()}.pdf`
    const storagePath = await saveFile(serverFileName, buffer)
    writtenFilePath = storagePath

    const sanitizedOriginalName = path.basename(originalName).replace(/[^\w.-]/g, '_')

    let extractedText = null
    let hasExtractedText = false
    let extractionStatus = 'PENDING'
    let extractionMessage = ''

    try {
      const pdfData = await pdfParse(buffer)
      const rawText = pdfData.text ? pdfData.text.trim() : ''

      if (rawText.length > 0) {
        extractedText = rawText
        hasExtractedText = true
        extractionStatus = 'EXTRACTED'
        extractionMessage = `Successfully extracted ${rawText.length.toLocaleString()} characters from ${pdfData.numpages || 1} page(s).`
      } else {
        extractionStatus = 'OCR_PENDING'
        extractionMessage = 'Scanned PDF detected (no digital text layer found). OCR is pending.'
      }
    } catch (parseError) {
      console.warn('pdf-parse extraction warning:', parseError.message)
      extractionStatus = 'OCR_PENDING'
      extractionMessage = 'Digital text layer could not be read; marked for OCR.'
    }

    if (!hasExtractedText) {
      try {
        const ocrResult = await ocrPdf(buffer)
        if (ocrResult.text.length > 0) {
          extractedText = ocrResult.text
          hasExtractedText = true
          extractionStatus = 'OCR_EXTRACTED'
          extractionMessage = `Scanned PDF detected. OCR read ${ocrResult.text.length.toLocaleString()} characters from ${ocrResult.pages} page(s)${ocrResult.truncated ? ' (only the first ' + ocrResult.pages + ' pages were scanned)' : ''}.`
        } else {
          extractionStatus = 'OCR_FAILED'
          extractionMessage = 'OCR ran but could not read any text from this scanned PDF. The scan quality may be too low.'
        }
      } catch (ocrError) {
        console.warn('OCR warning:', ocrError.message)
        extractionStatus = 'OCR_FAILED'
        extractionMessage = 'OCR failed on this scanned PDF. Please try a clearer scan or enter the text manually.'
      }
    }

    const [savedCase, savedDoc] = await prisma.$transaction(async (tx) => {
      let c = targetCase
      let d = null

      if (c) {
        const updateData = {
          extractedText: extractedText,
          status: hasExtractedText ? 'COMPLETED' : 'PENDING',
          pdfFileName: sanitizedOriginalName,
        }
        if (title && title.trim()) updateData.title = title.trim()
        if (court && court.trim()) updateData.court = court.trim()
        if (parsedDate) updateData.judgmentDate = parsedDate
        if (caseType && caseType.trim()) updateData.caseType = caseType.trim()

        const existingDoc = c.documents?.[0]
        if (existingDoc) {
          if (existingDoc.storagePath && existingDoc.storagePath !== storagePath) {
            oldFileToDelete = existingDoc.storagePath
          }
          d = await tx.document.update({
            where: { id: existingDoc.id },
            data: {
              fileName: sanitizedOriginalName,
              fileSize: file.size,
              mimeType: 'application/pdf',
              storagePath: storagePath,
              extractedText: extractedText,
            },
          })
        } else {
          d = await tx.document.create({
            data: {
              caseId: c.id,
              fileName: sanitizedOriginalName,
              fileSize: file.size,
              mimeType: 'application/pdf',
              storagePath: storagePath,
              extractedText: extractedText,
            },
          })
        }

        updateData.pdfUrl = `/api/documents/${d.id}`

        c = await tx.case.update({
          where: { id: c.id },
          data: updateData,
          include: {
            documents: true,
            _count: {
              select: {
                documents: true,
                citations: true,
                hearings: true,
              },
            },
          },
        })
      } else {
        const normalizedCaseNumber = caseNumber.trim()
        c = await tx.case.create({
          data: {
            title: title.trim(),
            caseNumber: normalizedCaseNumber,
            court: court?.trim() || null,
            judgmentDate: parsedDate,
            caseType: caseType?.trim() || 'Criminal',
            status: hasExtractedText ? 'COMPLETED' : 'PENDING',
            extractedText: extractedText,
            pdfFileName: sanitizedOriginalName,
            pdfUrl: null,
            userId: user.id,
          },
        })

        d = await tx.document.create({
          data: {
            caseId: c.id,
            fileName: sanitizedOriginalName,
            fileSize: file.size,
            mimeType: 'application/pdf',
            storagePath: storagePath,
            extractedText: extractedText,
          },
        })

        c = await tx.case.update({
          where: { id: c.id },
          data: {
            pdfUrl: `/api/documents/${d.id}`,
          },
          include: {
            documents: true,
            _count: {
              select: {
                documents: true,
                citations: true,
                hearings: true,
              },
            },
          },
        })
      }

      return [c, d]
    })

    if (oldFileToDelete) {
      await deleteFile(oldFileToDelete)
    }

    return NextResponse.json(
      {
        message: 'Judgment PDF uploaded and processed successfully.',
        case: savedCase,
        document: {
          id: savedDoc.id,
          fileName: savedDoc.fileName,
          fileSize: savedDoc.fileSize,
        },
        extraction: {
          status: extractionStatus,
          hasExtractedText,
          textLength: extractedText ? extractedText.length : 0,
          message: extractionMessage,
        },
      },
      { status: targetCase ? 200 : 201 },
    )
  } catch (error) {
    console.error('[POST /api/upload]', error)

    if (writtenFilePath) {
      await deleteFile(writtenFilePath)
    }

    return NextResponse.json({ message: 'Internal server error while uploading PDF.' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 })
}
