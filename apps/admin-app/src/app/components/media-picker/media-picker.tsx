import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as mediaApi from '../../api/media.api';
import { Button } from '../../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import { Input } from '../../../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';

const ALL_TYPES = '__all__';

interface MediaPickerProps {
  open: boolean;
  onClose: () => void;
  onSelect: (file: mediaApi.MediaFile) => void;
}

function isImage(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}

export function MediaPicker({ open, onClose, onSelect }: MediaPickerProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(ALL_TYPES);

  const { data, isLoading } = useQuery({
    queryKey: ['media-picker', typeFilter],
    queryFn: () =>
      mediaApi.listMedia({
        mimeType: typeFilter === 'application/pdf' ? typeFilter : undefined,
        limit: 100,
      }),
    enabled: open,
  });

  const allFiles = data?.data ?? [];
  const files = allFiles
    .filter((f) => (typeFilter === 'image' ? isImage(f.mimeType) : true))
    .filter((f) =>
      search ? f.originalName.toLowerCase().includes(search.toLowerCase()) : true,
    );

  const handleSelect = (file: mediaApi.MediaFile) => {
    onSelect(file);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Choose from Media Library</DialogTitle>
        </DialogHeader>

        <div className="flex gap-3 mb-4">
          <Input
            placeholder="Search by filename…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1"
          />
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-36">
              <SelectValue>
                {typeFilter === ALL_TYPES
                  ? 'All Files'
                  : typeFilter === 'image'
                  ? 'Images'
                  : 'PDFs'}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_TYPES}>All Files</SelectItem>
              <SelectItem value="image">Images</SelectItem>
              <SelectItem value="application/pdf">PDFs</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading && <p className="text-muted-foreground text-sm">Loading…</p>}

        {!isLoading && files.length === 0 && (
          <p className="text-muted-foreground text-sm">No files found.</p>
        )}

        <div className="grid grid-cols-3 gap-3 max-h-96 overflow-y-auto">
          {files.map((file) => (
            <button
              key={file.id}
              type="button"
              onClick={() => handleSelect(file)}
              className="rounded border bg-muted/30 overflow-hidden text-left hover:border-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {isImage(file.mimeType) ? (
                <img
                  src={mediaApi.getFileUrl(file.storagePath)}
                  alt={file.originalName}
                  className="w-full h-24 object-cover"
                />
              ) : (
                <div className="w-full h-24 flex items-center justify-center bg-muted">
                  <span className="text-xs text-muted-foreground uppercase">PDF</span>
                </div>
              )}
              <p className="p-1 text-xs truncate" title={file.originalName}>
                {file.originalName}
              </p>
            </button>
          ))}
        </div>

        <div className="flex justify-end mt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
