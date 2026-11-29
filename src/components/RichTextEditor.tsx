'use client'

import { useEditor, useEditorState, EditorContent, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

export default function RichTextEditor({
  value,
  onChange,
  placeholder,
  id,
}: {
  value: string
  onChange: (html: string) => void
  placeholder?: string
  id?: string
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [3] },
        code: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
        strike: false,
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: 'https',
          protocols: ['http', 'https', 'mailto'],
          HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
        },
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        'aria-label': placeholder ?? 'Description',
        class:
          'project-description min-h-[180px] p-4 text-white focus:outline-none [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mt-3 [&_strong]:text-white [&_b]:text-white [&_a]:text-blue-300',
      },
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? '' : editor.getHTML()),
  })

  return (
    <div className="border border-white/20 bg-white/10 focus-within:ring-2 focus-within:ring-blue-500">
      {editor ? <Toolbar editor={editor} /> : <div className="h-11 border-b border-white/20" />}
      <EditorContent editor={editor} />
      {!editor && <div className="min-h-[180px] p-4 text-slate-400">…</div>}
    </div>
  )
}

function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      h3: editor.isActive('heading', { level: 3 }),
      bullet: editor.isActive('bulletList'),
      ordered: editor.isActive('orderedList'),
      link: editor.isActive('link'),
    }),
  })

  const setLink = () => {
    const previous = editor.getAttributes('link').href as string | undefined
    const url = window.prompt('URL du lien (https://…) — vide pour retirer', previous ?? 'https://')
    if (url === null) return
    if (url.trim() === '' || url.trim() === 'https://') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      return
    }
    if (!/^(https?:\/\/|mailto:)/i.test(url.trim())) {
      window.alert('Le lien doit commencer par https://, http:// ou mailto:')
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
  }

  const buttons: { label: string; title: string; active?: boolean; run: () => void; className?: string }[] = [
    { label: 'B', title: 'Gras', active: state.bold, run: () => editor.chain().focus().toggleBold().run(), className: 'font-bold' },
    { label: 'I', title: 'Italique', active: state.italic, run: () => editor.chain().focus().toggleItalic().run(), className: 'italic' },
    { label: 'U', title: 'Souligné', active: state.underline, run: () => editor.chain().focus().toggleUnderline().run(), className: 'underline' },
    { label: 'H', title: 'Intertitre', active: state.h3, run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), className: 'font-bold' },
    { label: '•', title: 'Liste à puces', active: state.bullet, run: () => editor.chain().focus().toggleBulletList().run() },
    { label: '1.', title: 'Liste numérotée', active: state.ordered, run: () => editor.chain().focus().toggleOrderedList().run() },
    { label: 'Lien', title: 'Lien', active: state.link, run: setLink },
    { label: '↶', title: 'Annuler', run: () => editor.chain().focus().undo().run() },
    { label: '↷', title: 'Rétablir', run: () => editor.chain().focus().redo().run() },
  ]

  return (
    <div role="toolbar" aria-label="Mise en forme" className="flex flex-wrap gap-1 p-1.5 border-b border-white/20 bg-black/20">
      {buttons.map((b) => (
        <button
          key={b.title}
          type="button"
          title={b.title}
          aria-label={b.title}
          aria-pressed={b.active}
          onMouseDown={(e) => e.preventDefault()}
          onClick={b.run}
          className={`min-w-9 h-8 px-2 text-sm text-white transition-colors ${
            b.active ? 'bg-blue-600' : 'bg-white/10 hover:bg-white/20'
          } ${b.className ?? ''}`}
        >
          {b.label}
        </button>
      ))}
    </div>
  )
}
