import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 42,
          background: 'linear-gradient(145deg, #0B2A5E 0%, #061736 55%, #030B1B 100%)',
          border: '4px solid rgba(240, 199, 94, 0.5)',
        }}
      >
        <svg viewBox="0 0 88 72" width="132" height="108" fill="none">
          <path d="M44 8L47 8L48.5 15H55L53 21H34L36.5 15H42.5L44 8Z" fill="#F0C75E" />
          <path d="M27 24H60L57.5 31H23.5L27 24Z" fill="#FDE68A" />
          <path d="M31 26.2H37V28.6H31V26.2ZM40 26.2H46V28.6H40V26.2ZM49 26.2H54.5V28.6H49V26.2Z" fill="#041024" />
          <path d="M14 35L75 30L63 49C55.5 52.5 42 54.5 25 53L14 35Z" fill="#F0C75E" />
          <path d="M21 38L68 33.8L65.5 37.2L22.5 40.8L21 38Z" fill="#FFF8D6" />
          <path d="M5 57C21 49.5 41 49.5 64 55.5C72 57.5 79 56.5 84 53.5C78 60.5 68 62.5 55 59.8C37 55.8 19 56.5 5 61.5V57Z" fill="#C99722" />
          <path d="M14 64.5C30 59.5 48 60.2 68 64.2C74 65.4 79.5 64.5 83 62.5C77.5 67.8 67.5 69.2 54.5 66.8C39.5 64 25.5 64.2 14 67.5V64.5Z" fill="#38BDF8" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
