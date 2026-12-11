import {useState} from 'react';
import {COUNSELOR_NAME} from '../data/majors';

interface CounselorAvatarProps {
  size?: 'sm' | 'md' | 'lg';
}

const AVATAR_SRC = '/src/assets/images/guru_bk_riska_puspita_1796993495629.jpg';

export function CounselorAvatar({size = 'md'}: CounselorAvatarProps) {
  const [hasError, setHasError] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'w-10 h-10 text-xs'
      : size === 'lg'
        ? 'w-20 h-20 text-xl'
        : 'w-12 h-12 text-sm';

  if (hasError) {
    return (
      <div
        className={`${sizeClass} rounded-2xl bg-gradient-to-br from-pink-100 to-purple-100 border border-pink-200 text-purple-900 font-display font-bold flex items-center justify-center shrink-0`}
        aria-label={COUNSELOR_NAME}
      >
        RP
      </div>
    );
  }

  return (
    <img
      src={AVATAR_SRC}
      alt={`Foto profil ${COUNSELOR_NAME}`}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`${sizeClass} rounded-2xl object-cover border-2 border-pink-200 bg-pink-50 shrink-0`}
    />
  );
}
