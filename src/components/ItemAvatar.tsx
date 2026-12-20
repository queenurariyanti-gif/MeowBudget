import { useEffect, useState } from 'react';

interface ItemAvatarProps {
  imageUrl?: string;
  emoji: string;
  alt: string;
  className?: string;
  emojiClassName?: string;
  style?: React.CSSProperties;
}

export function ItemAvatar({
  imageUrl,
  emoji,
  alt,
  className = 'w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border overflow-hidden',
  emojiClassName = 'text-xl',
  style,
}: ItemAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  const cleanUrl = (imageUrl || '').trim();
  const hasValidUrl = /^https?:\/\/.+/i.test(cleanUrl) && !imgFailed;

  return (
    <div className={className} style={style}>
      {hasValidUrl ? (
        <img
          src={cleanUrl}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className={emojiClassName}>{emoji}</span>
      )}
    </div>
  );
}
