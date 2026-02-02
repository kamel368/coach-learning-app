import { useRef, useMemo } from 'react';
import ReactQuill, { Quill } from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import ImageUploader from 'quill-image-uploader';
// TODO: Migrer vers Supabase Storage
// import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
// import { storage } from '../firebase';

Quill.register('chapters/imageUploader', ImageUploader);

export default function RichTextEditor({ value, onChange, placeholder = "Commence à écrire..." }) {
  const quillRef = useRef(null);

  const chapters = useMemo(() => ({
    toolbar: {
      container: [
        [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ 'color': [] }, { 'background': [] }],
        [{ 'align': [] }],
        [{ 'list': 'ordered'}, { 'list': 'bullet' }],
        ['blockquote', 'code-block'],
        ['link', 'image', 'video'],
        [{ 'indent': '-1'}, { 'indent': '+1' }],
        ['clean'],
      ],
    },
    imageUploader: {
      upload: async (file) => {
        // TODO: Migrer vers Supabase Storage
        console.warn('Upload d\'image désactivé (Firebase Storage supprimé)');
        alert('L\'upload d\'images n\'est pas encore migré vers Supabase');
        throw new Error('Image upload not yet migrated to Supabase');
        /*
        const storageRef = ref(storage, `lessons/images/${Date.now()}_${file.name}`);
        await uploadBytes(storageRef, file);
        const url = await getDownloadURL(storageRef);
        return url;
        */
      }
    },
  }), []);

  const formats = [
    'header',
    'bold', 'italic', 'underline', 'strike',
    'color', 'background',
    'align',
    'list', 'bullet', 'indent',
    'blockquote', 'code-block',
    'link', 'image', 'video',
  ];

  return (
    <div style={{ 
      border: '1px solid #e5e7eb', 
      borderRadius: '8px', 
      overflow: 'hidden',
      backgroundColor: '#ffffff'
    }}>
      <ReactQuill
        ref={quillRef}
        theme="snow"
        value={value}
        onChange={onChange}
        chapters={chapters}
        formats={formats}
        placeholder={placeholder}
        style={{ 
          minHeight: '500px',
          backgroundColor: '#ffffff'
        }}
      />
    </div>
  );
}
