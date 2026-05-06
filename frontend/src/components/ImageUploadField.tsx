import { useRef } from 'react';

interface ImageUploadFieldProps {
  imageUrls: string[];
  onChange: (urls: string[]) => void;
}

// Converts selected mobile/desktop photos into local data URLs.
export default function ImageUploadField({ imageUrls, onChange }: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const toDataUrl = (file: File) =>
      new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('File read error'));
        reader.readAsDataURL(file);
      });

    const selected = Array.from(files).slice(0, 5);
    const urls = await Promise.all(selected.map(toDataUrl));
    onChange([...imageUrls, ...urls].slice(0, 10));
  };

  const removeImage = (index: number) => {
    onChange(imageUrls.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="px-3 py-2 text-sm font-medium rounded-lg border border-blue-300 text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors"
        >
          Ajouter des photos
        </button>
        <span className="text-xs text-gray-500 self-center">Mobile: appareil photo active via capture</span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {imageUrls.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {imageUrls.map((url, index) => (
            <div key={`${url}-${index}`} className="relative rounded-lg overflow-hidden border border-gray-200 bg-gray-100">
              <img src={url} alt={`Observation ${index + 1}`} className="w-full h-28 object-cover" />
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white text-xs hover:bg-black"
                aria-label="Supprimer l'image"
              >
                X
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
