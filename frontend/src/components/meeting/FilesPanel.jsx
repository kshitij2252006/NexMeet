import { useRef, useState } from 'react';
import {
  Upload,
  Download,
  Trash2,
  FileText,
  Image as ImageIcon,
  FileArchive,
  File as FileIcon,
  Loader2,
} from 'lucide-react';
import api from '../../services/api';
import { formatDateTime, formatFileSize } from '../../utils/formatters';

const ALLOWED_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'txt',
  'csv',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'zip',
  'pptx',
  'xlsx',
];

function getFileIcon(filename = '') {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) return ImageIcon;
  if (['zip'].includes(ext)) return FileArchive;
  if (['pdf', 'doc', 'docx', 'txt', 'csv', 'pptx', 'xlsx'].includes(ext)) return FileText;
  return FileIcon;
}

export default function FilesPanel({
  meetingId,
  files,
  currentUserId,
  hostId,
  onFileUploaded,
  onFileDeleted,
  toast,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [downloadingId, setDownloadingId] = useState('');

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      toast.error(
        'Unsupported file type. Allowed: PDF, DOCX, DOC, TXT, CSV, PNG, JPG, WEBP, ZIP, PPTX, XLSX.'
      );
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      toast.error('File exceeds the 25 MB limit.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setUploadProgress(0);

    try {
      const { data } = await api.post(`/files/${meetingId}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          }
        },
      });
      onFileUploaded?.(data.file);
      toast.success(`Shared "${data.file.filename}"`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to upload file.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDownload = async (fileItem) => {
    setDownloadingId(fileItem.id);
    try {
      const response = await api.get(`/files/${meetingId}/${fileItem.id}/download`, {
        responseType: 'blob',
      });
      const blobUrl = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileItem.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Download failed.');
    } finally {
      setDownloadingId('');
    }
  };

  const handleDelete = async (fileId) => {
    try {
      await api.delete(`/files/${meetingId}/${fileId}`);
      onFileDeleted?.(fileId);
      toast.info('File removed from meeting.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete file.');
    }
  };

  return (
    <div className="flex flex-col h-full p-4 space-y-4">
      <div>
        <input
          ref={inputRef}
          type="file"
          onChange={handleFileSelect}
          className="hidden"
          accept={ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(',')}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-full py-3 px-4 rounded-2xl border-2 border-dashed border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Uploading ({uploadProgress}%)...
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" />
              Upload File (Max 25 MB)
            </>
          )}
        </button>

        {uploading && (
          <div className="mt-2 h-1.5 w-full rounded-full bg-stone-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-150"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )}

        <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 text-center">
          PDF, DOCX, TXT, PNG, JPG, PPTX, XLSX, ZIP
        </p>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5">
        {files.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center text-slate-400 px-4">
            <FileIcon className="w-8 h-8 mb-2 opacity-60" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No shared files</p>
            <p className="text-xs mt-1">
              Files uploaded here are accessible only to participants of this meeting.
            </p>
          </div>
        ) : (
          files.map((file) => {
            const Icon = getFileIcon(file.filename);
            const canDelete = file.uploaderId === currentUserId || hostId === currentUserId;
            return (
              <div
                key={file.id}
                className="p-3 rounded-2xl bg-[#FAF9F6] dark:bg-[#0D1424] border border-stone-200 dark:border-white/10 flex items-start justify-between gap-2.5"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate" title={file.filename}>
                      {file.filename}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {formatFileSize(file.fileSize)} • {file.uploaderName}
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">{formatDateTime(file.uploadedAt)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDownload(file)}
                    disabled={downloadingId === file.id}
                    className="p-2 rounded-xl bg-stone-100 dark:bg-white/[0.06] hover:bg-emerald-600 text-slate-700 dark:text-slate-200 hover:text-white transition-colors"
                    title="Download file"
                  >
                    {downloadingId === file.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(file.id)}
                      className="p-2 rounded-xl bg-stone-100 dark:bg-white/[0.06] hover:bg-rose-600 text-slate-600 dark:text-slate-300 hover:text-white transition-colors"
                      title="Delete file"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
