import { NextResponse } from 'next/server'
import pdfParseModule from 'pdf-parse'
const pdfParse = typeof pdfParseModule === 'function' ? pdfParseModule : (pdfParseModule?.default || pdfParseModule)
import { verifyToken } from '../../../../../lib/auth.js'
import { prisma } from '../../../../../lib/prisma.js'
import { readFile } from '../../../../../lib/storage.js'
import { ocrPdf } from '../../../../../lib/ocr.js'

export const maxDuration = 60

export async function POST(request, { params }) {
  try {
    const user = await verifyToken(request)
    if (!user) {
      return NextResponse.json({ message: 'Unauthorized.' }, { status: 401 })
    }

    const { id } = params
    if (!id) {
      return NextResponse.json({ message: 'Case ID is required.' }, { status: 400 })
    }

    const caseRecord = await prisma.case.findFirst({
      where: {
        id,
        userId: user.id,
      },
      include: {
        documents: {
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!caseRecord) {
      return NextResponse.json(
        { message: 'Case not found or you do not have permission to access it.' },
        { status: 404 },
      )
    }

    const doc = caseRecord.documents?.[0]
    if (!doc || !doc.storagePath) {
      return NextResponse.json(
        {
          message: 'No attached PDF document found for this case. Please upload a PDF first.',
          code: 'NO_ATTACHED_DOCUMENT',
        },
        { status: 400 },
      )
    }

    const buffer = await readFile(doc.storagePath)
    if (!buffer) {
      return NextResponse.json(
        { message: 'Stored PDF file not found in storage.', code: 'FILE_NOT_FOUND' },
        { status: 404 },
      )
    }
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
        extractionMessage = 'Scanned PDF detected (no digital text layer found). Marked for OCR.'
      }
    } catch (parseErr) {
      console.warn('pdf-parse re-extraction warning:', parseErr.message)
      extractionStatus = 'OCR_PENDING'
      extractionMessage = `Text extraction failed: ${parseErr.message}. Marked for OCR.`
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

    const [updatedDoc, updatedCase] = await prisma.$transaction([
      prisma.document.update({
        where: { id: doc.id },
        data: {
          extractedText: extractedText,
        },
      }),
      prisma.case.update({
        where: { id: caseRecord.id },
        data: {
          extractedText: extractedText,
          status: hasExtractedText ? 'COMPLETED' : 'PENDING',
        },
        include: {
          documents: true,
          summary: true,
          _count: {
            select: {
              documents: true,
              citations: true,
              hearings: true,
            },
          },
        },
      }),
    ])

    return NextResponse.json({
      message: extractionMessage,
      extractionStatus,
      hasExtractedText,
      textLength: extractedText ? extractedText.length : 0,
      case: updatedCase,
      document: updatedDoc,
    })
  } catch (error) {
    console.error('[POST /api/cases/[id]/re-extract]', error)
    return NextResponse.json({ message: 'Internal server error during text re-extraction.' }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 })
}
