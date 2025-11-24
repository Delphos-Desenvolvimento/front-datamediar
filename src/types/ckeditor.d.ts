declare module '@ckeditor/ckeditor5-react' {
  import { Component } from 'react';
  
  interface CKEditorProps {
    editor: any;
    data?: string;
    config?: any;
    disabled?: boolean;
    onReady?: (editor: any) => void;
    onChange?: (event: any, editor: any) => void;
    onBlur?: (event: any, editor: any) => void;
    onFocus?: (event: any, editor: any) => void;
  }
  
  export class CKEditor extends Component<CKEditorProps> {}
}

declare module '@ckeditor/ckeditor5-build-classic' {
  const ClassicEditor: any;
  export default ClassicEditor;
} 