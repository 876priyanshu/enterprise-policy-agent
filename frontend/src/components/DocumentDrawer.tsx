// import React, { useState, useRef } from 'react';
// import { X, UploadCloud, FileText, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
// import { apiClient } from '../api/client';

// export interface UploadedDoc {
//   filename: string;
//   chunks: number;
//   status: 'indexed' | 'processing' | 'failed';
//   timestamp: string;
// }

// interface DocumentDrawerProps {
//   isOpen: boolean;
//   onClose: () => void;
//   documents: UploadedDoc[];
//   onUploadSuccess: (doc: UploadedDoc) => void;
// }

// export const DocumentDrawer: React.FC<DocumentDrawerProps> = ({
//   isOpen,
//   onClose,
//   documents,
//   onUploadSuccess,
// }) => {
//   const [isDragging, setIsDragging] = useState(false);
//   const [uploading, setUploading] = useState(false);
//   const [error, setError] = useState<string | null>(null);
//   const fileInputRef = useRef<HTMLInputElement>(null);

//   if (!isOpen) return null;

//   const handleFile = async (file: File) => {
//     if (!file.name.toLowerCase().endsWith('.pdf')) {
//       setError('Only PDF policy documents are supported.');
//       return;
//     }

//     setError(null);
//     setUploading(true);

//     const formData = new FormData();
//     formData.append('file', file);

//     try {
//       const res = await apiClient.post('/documents/upload', formData, {
//         headers: { 'Content-Type': 'multipart/form-data' },
//       });

//       onUploadSuccess({
//         filename: res.data.filename || file.name,
//         chunks: res.data.chunks_stored || 0,
//         status: 'indexed',
//         timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
//       });
//     } catch (err: any) {
//       setError(err.response?.data?.detail || 'Failed to ingest document.');
//     } finally {
//       setUploading(false);
//     }
//   };

//   return (
//     <div className="fixed inset-0 z-50 flex justify-end bg-zinc-900/20 backdrop-blur-[1px]">
//       <div className="w-full max-w-md bg-white h-full border-l border-zinc-200 flex flex-col">
//         {/* Header */}
//         <div className="h-14 px-5 border-b border-zinc-200 flex items-center justify-between">
//           <div>
//             <h3 className="text-sm font-semibold text-zinc-900">Knowledge Base</h3>
//             <p className="text-xs text-zinc-500">Ingest PDF policies into ChromaDB</p>
//           </div>
//           <button
//             onClick={onClose}
//             className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition cursor-pointer"
//           >
//             <X className="w-4 h-4" />
//           </button>
//         </div>

//         {/* Upload Dropzone */}
//         <div className="p-5 space-y-4 border-b border-zinc-200">
//           <div
//             onDragOver={(e) => {
//               e.preventDefault();
//               setIsDragging(true);
//             }}
//             onDragLeave={() => setIsDragging(false)}
//             onDrop={(e) => {
//               e.preventDefault();
//               setIsDragging(false);
//               if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
//             }}
//             onClick={() => fileInputRef.current?.click()}
//             className={`border border-dashed rounded-lg p-6 text-center transition cursor-pointer ${
//               isDragging
//                 ? 'border-indigo-600 bg-indigo-50/40'
//                 : 'border-zinc-300 hover:border-zinc-400 bg-zinc-50/50'
//             }`}
//           >
//             <input
//               ref={fileInputRef}
//               type="file"
//               accept=".pdf"
//               className="hidden"
//               onChange={(e) => {
//                 if (e.target.files?.[0]) handleFile(e.target.files[0]);
//               }}
//             />

//             {uploading ? (
//               <div className="flex flex-col items-center gap-2 py-2">
//                 <Loader2 className="w-5 h-5 text-zinc-900 animate-spin" />
//                 <p className="text-xs font-medium text-zinc-700">
//                   Chunking & generating embeddings...
//                 </p>
//               </div>
//             ) : (
//               <div className="flex flex-col items-center gap-1.5">
//                 <UploadCloud className="w-5 h-5 text-zinc-500" />
//                 <p className="text-xs font-medium text-zinc-900">
//                   Click to upload or drag and drop
//                 </p>
//                 <p className="text-[11px] text-zinc-500 font-mono">PDF only • Max 25MB</p>
//               </div>
//             )}
//           </div>

//           {error && (
//             <div className="flex items-start gap-2 p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
//               <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
//               <span>{error}</span>
//             </div>
//           )}
//         </div>

//         {/* Indexed Files List */}
//         <div className="flex-1 overflow-y-auto p-5">
//           <div className="flex items-center justify-between mb-3">
//             <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
//               Session Uploads ({documents.length})
//             </span>
//           </div>

//           {documents.length === 0 ? (
//             <div className="text-center py-12 border border-zinc-200 rounded-lg bg-zinc-50/50">
//               <FileText className="w-5 h-5 text-zinc-400 mx-auto mb-2" />
//               <p className="text-xs text-zinc-500">No documents uploaded in this session.</p>
//             </div>
//           ) : (
//             <div className="space-y-2">
//               {documents.map((doc, idx) => (
//                 <div
//                   key={idx}
//                   className="p-3 rounded-md border border-zinc-200 bg-white flex items-center justify-between"
//                 >
//                   <div className="flex items-center gap-2.5 min-w-0">
//                     <FileText className="w-4 h-4 text-zinc-400 shrink-0" />
//                     <div className="truncate">
//                       <p className="text-xs font-medium text-zinc-900 truncate">
//                         {doc.filename}
//                       </p>
//                       <p className="text-[11px] font-mono text-zinc-500">
//                         {doc.chunks} vectors • {doc.timestamp}
//                       </p>
//                     </div>
//                   </div>
//                   <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
//                     <CheckCircle2 className="w-3 h-3" />
//                     Indexed
//                   </span>
//                 </div>
//               ))}
//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// };

import React, { useState, useRef, useEffect } from 'react';
import { X, UploadCloud, FileText, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { apiClient } from '../api/client';
import { fetchDocuments } from '../api/policyApi';

export interface UploadedDoc {
  filename: string;
  chunks: number;
  status: 'indexed' | 'processing' | 'failed';
  timestamp: string;
}

interface DocumentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  documents: UploadedDoc[];
  onUploadSuccess: (doc: UploadedDoc) => void;
  onSyncDocuments?: (docs: UploadedDoc[]) => void;
}

export const DocumentDrawer: React.FC<DocumentDrawerProps> = ({
  isOpen,
  onClose,
  documents,
  onUploadSuccess,
  onSyncDocuments,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    (async () => {
      setLoadingDocs(true);
      try {
        const names = await fetchDocuments();
        if (!active || !onSyncDocuments) return;

        const existingByName = new Map(documents.map((d) => [d.filename, d]));
        const merged: UploadedDoc[] = names.map((name) => {
          const prev = existingByName.get(name);
          return (
            prev ?? {
              filename: name,
              chunks: 0,
              status: 'indexed',
              timestamp: 'ChromaDB',
            }
          );
        });

        for (const doc of documents) {
          if (!merged.some((m) => m.filename === doc.filename)) {
            merged.push(doc);
          }
        }

        onSyncDocuments(merged);
      } catch (err: any) {
        if (active) {
          setError(err.response?.data?.detail || 'Failed to load indexed documents.');
        }
      } finally {
        if (active) setLoadingDocs(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF policy documents are supported.');
      return;
    }

    setError(null);
    setUploading(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await apiClient.post('/documents/upload', formData, {
        headers: { 'Content-Type': undefined },
      });

      onUploadSuccess({
        filename: res.data.filename || file.name,
        chunks: res.data.chunks_stored || 0,
        status: 'indexed',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to ingest document.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-zinc-900/20 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-white h-full border-l border-zinc-200 flex flex-col">
        {/* Header */}
        <div className="h-14 px-5 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">Knowledge Base</h3>
            <p className="text-xs text-zinc-500">Ingest PDF policies into ChromaDB</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Upload Dropzone */}
        <div className="p-5 space-y-4 border-b border-zinc-200">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border border-dashed rounded-lg p-6 text-center transition cursor-pointer ${
              isDragging
                ? 'border-indigo-600 bg-indigo-50/40'
                : 'border-zinc-300 hover:border-zinc-400 bg-zinc-50/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleFile(e.target.files[0]);
              }}
            />

            {uploading ? (
              <div className="flex flex-col items-center gap-2 py-2">
                <Loader2 className="w-5 h-5 text-zinc-900 animate-spin" />
                <p className="text-xs font-medium text-zinc-700">
                  Chunking & generating embeddings...
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                <UploadCloud className="w-5 h-5 text-zinc-500" />
                <p className="text-xs font-medium text-zinc-900">
                  Click to upload or drag and drop
                </p>
                <p className="text-[11px] text-zinc-500 font-mono">PDF only • Max 25MB</p>
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Indexed Files List */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
              Indexed Documents ({documents.length})
            </span>
            {loadingDocs && <Loader2 className="w-3.5 h-3.5 text-zinc-400 animate-spin" />}
          </div>

          {documents.length === 0 ? (
            <div className="text-center py-12 border border-zinc-200 rounded-lg bg-zinc-50/50">
              <FileText className="w-5 h-5 text-zinc-400 mx-auto mb-2" />
              <p className="text-xs text-zinc-500">No documents indexed yet.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {documents.map((doc, idx) => (
                <div
                  key={`${doc.filename}-${idx}`}
                  className="p-3 rounded-md border border-zinc-200 bg-white flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-zinc-400 shrink-0" />
                    <div className="truncate">
                      <p className="text-xs font-medium text-zinc-900 truncate">
                        {doc.filename}
                      </p>
                      <p className="text-[11px] font-mono text-zinc-500">
                        {doc.chunks > 0 ? `${doc.chunks} vectors • ` : ''}
                        {doc.timestamp}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    Indexed
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};