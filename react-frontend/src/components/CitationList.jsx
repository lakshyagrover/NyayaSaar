import BookmarkButton from './BookmarkButton.jsx'

const GROUPS = [
  { label: 'Cases Cited', types: ['case_law', 'case_name'], box: 'badge-case', tag: 'Case' },
  { label: 'Acts & Statutes', types: ['statute'], box: 'badge-act', tag: 'Act' },
  { label: 'Sections & Articles', types: ['section'], box: 'badge-section', tag: 'Section' },
]

export default function CitationList({ citations }) {
  return (
    <div className="space-y-4">
      {GROUPS.map((group) => {
        const items = citations.filter((c) => group.types.includes(c.type))
        if (items.length === 0) return null
        return (
          <div key={group.label}>
            <p className="text-sm font-semibold text-court-navy mb-1 flex items-center gap-2">
              <span className={group.box}>{group.tag}</span>
              {group.label} ({items.length})
            </p>
            <div className="divide-y divide-gray-100">
              {items.map((c, idx) => (
                <div key={c.id || idx} className="py-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2 min-w-0">
                      {c.id && (
                        <BookmarkButton
                          url={`/bookmarks/citation/${c.id}`}
                          bookmarked={c.bookmarked}
                          size="text-sm"
                          label="this citation"
                        />
                      )}
                      <p className="text-sm font-semibold text-gray-900 break-words">{c.citation}</p>
                    </div>
                    <span className={`${group.box} shrink-0`}>{group.tag}</span>
                  </div>
                  {c.context && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      <span className="font-medium">Where it appears:</span> {c.context}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
