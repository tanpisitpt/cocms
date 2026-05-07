import { useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as mediaApi from '../../api/media.api';
import { Button } from '../../../components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../../components/ui/alert-dialog';

const ALL_TYPES = '__all__';

const TYPE_OPTIONS = [
  { label: 'All Files', value: ALL_TYPES },
  { label: 'Images', value: 'image' },
  { label: 'PDFs', value: 'application/pdf' },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function isImage(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}

interface DeleteState {
  id: string;
  name: string;
  warnings: string[];
}

export function MediaLibraryPage() {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [typeFilter, setTypeFilter] = useState(ALL_TYPES);
  const [deleteState, setDeleteState] = useState<DeleteState | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const mimeTypeParam =
    typeFilter === ALL_TYPES
      ? undefined
      : typeFilter === 'image'
      ? undefined
      : typeFilter;

  const { data, isLoading } = useQuery({
    queryKey: ['media', typeFilter],
    queryFn: () => mediaApi.listMedia({ mimeType: mimeTypeParam }),
  });

  const allFiles = data?.data ?? [];
  const files =
    typeFilter === 'image' ? allFiles.filter((f) => isImage(f.mimeType)) : allFiles;

  const uploadMutation = useMutation({
    mutationFn: (file: File) => mediaApi.uploadMedia(file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['media'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => mediaApi.deleteMedia(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['media'] });
      setDeleteState(null);
      setPendingDeleteId(null);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadMutation.mutate(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDeleteClick = async (file: mediaApi.MediaFile) => {
    setPendingDeleteId(file.id);
    try {
      const result = await mediaApi.deleteMedia(file.id);
      if (result.warnings.length > 0) {
        setDeleteState({ id: file.id, name: file.originalName, warnings: result.warnings });
        deleteMutation.reset();
      } else {
        qc.invalidateQueries({ queryKey: ['media'] });
      }
    } catch {
      setPendingDeleteId(null);
    }
    setPendingDeleteId(null);
  };

  const handleConfirmDelete = () => {
    if (deleteState) {
      qc.invalidateQueries({ queryKey: ['media'] });
      setDeleteState(null);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Media Library</h1>
        <Button onClick={() => fileInputRef.current?.click()} disabled={uploadMutation.isPending}>
          {uploadMutation.isPending ? 'Uploading…' : 'Upload'}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      <div className="flex gap-3">
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-40">
            <SelectValue>
              {TYPE_OPTIONS.find((o) => o.value === typeFilter)?.label ?? 'All Files'}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {TYPE_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading && <p className="text-muted-foreground">Loading…</p>}

      {!isLoading && files.length === 0 && (
        <p className="text-muted-foreground">No files found.</p>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {files.map((file) => (
          <div key={file.id} className="group relative rounded border bg-muted/30 overflow-hidden">
            {isImage(file.mimeType) ? (
              <img
                src={mediaApi.getFileUrl(file.storagePath)}
                alt={file.originalName}
                className="w-full h-32 object-cover"
              />
            ) : (
              <div className="w-full h-32 flex items-center justify-center bg-muted">
                <span className="text-xs text-muted-foreground uppercase">PDF</span>
              </div>
            )}
            <div className="p-2 space-y-1">
              <p className="text-xs font-medium truncate" title={file.originalName}>
                {file.originalName}
              </p>
              <p className="text-xs text-muted-foreground">{formatBytes(file.fileSize)}</p>
              <Button
                variant="destructive"
                size="sm"
                className="w-full"
                disabled={pendingDeleteId === file.id}
                onClick={() => handleDeleteClick(file)}
              >
                Delete
              </Button>
            </div>
          </div>
        ))}
      </div>

      <AlertDialog open={!!deleteState} onOpenChange={(open) => !open && setDeleteState(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>File is in use</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{deleteState?.name}</strong> is used as a featured image in:
              <ul className="mt-2 list-disc list-inside">
                {deleteState?.warnings.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
              The file has been deleted and these featured images have been cleared.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!deleteMutation.error}
        onOpenChange={() => deleteMutation.reset()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete failed</AlertDialogTitle>
            <AlertDialogDescription>Could not delete the file. Please try again.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
