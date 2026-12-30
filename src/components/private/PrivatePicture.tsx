import React, { useEffect, useState } from 'react';

export type LoadImage = (id: string) => Promise<Blob | null>;

/** Decrypts one picture and shows it. The readable copy is released as soon as it leaves the screen. */
function PrivatePicture({ id, alt, load }: { id: string; alt: string; load: LoadImage }) {
  const [url, setUrl] = useState('');
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let address = '';
    let left = false;
    load(id).then((blob) => {
      if (left) return;
      if (!blob) { setMissing(true); return; }
      address = URL.createObjectURL(blob);
      setUrl(address);
    }).catch(() => { if (!left) setMissing(true); });
    return () => {
      left = true;
      if (address) URL.revokeObjectURL(address);
    };
  }, [id, load]);

  if (missing) return <span className="picture-missing">This picture is not stored in this browser. Restoring a backup that contains it brings it back.</span>;
  return url ? <img src={url} alt={alt} draggable={false} /> : <span className="picture-loading" />;
}

export default PrivatePicture;
