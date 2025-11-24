import React, { useRef } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { useNotifications } from '@/hooks/useNotifications';

interface CKEditorProps {
  value: string;
  onChange: (data: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function EmailCKEditor({ value, onChange, placeholder, disabled }: CKEditorProps) {
  const { info } = useNotifications();
  const editorRef = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any

  const editorConfiguration = {
    placeholder: placeholder || 'Digite o conteúdo do email...',
    toolbar: [
      'heading',
      '|',
      'bold',
      'italic',
      '|',
      'numberedList',
      'bulletedList',
      '|',
      'link',
      'blockQuote',
      '|',
      'undo',
      'redo',
    ],
    link: {
      addTargetToExternalLinks: true,
      defaultProtocol: 'https://',
    },
  };

  return (
    <div className="w-full border rounded-md">
      <CKEditor
        editor={ClassicEditor}
        config={editorConfiguration}
        data={value}
        disabled={disabled}
        onReady={editor => {
          // Editor está pronto para uso
          console.log('CKEditor está pronto:', editor);
          editorRef.current = editor;
          info('Editor CKEditor carregado com sucesso!');
        }}
        onChange={(event, editor) => {
          const data = editor.getData();
          onChange(data);
        }}
        onBlur={(event, editor) => {
          // Editor perdeu o foco
        }}
        onFocus={(event, editor) => {
          // Editor ganhou o foco
        }}
      />
    </div>
  );
}
