import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'VISION SHIPPING — Smart Sea Freight & Factory Sourcing from China to Egypt, Saudi Arabia & UAE';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'radial-gradient(circle at 25% 25%, #0D3A7A 0%, #051636 52%, #020817 100%)',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
          padding: '60px',
          position: 'relative',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '24px',
            marginBottom: '26px',
          }}
        >
          <svg viewBox="0 0 88 72" width="128" height="104" fill="none">
            <path d="M44 8L47 8L48.5 15H55L53 21H34L36.5 15H42.5L44 8Z" fill="#F0C75E" />
            <path d="M27 24H60L57.5 31H23.5L27 24Z" fill="#FDE68A" />
            <path d="M31 26.2H37V28.6H31V26.2ZM40 26.2H46V28.6H40V26.2ZM49 26.2H54.5V28.6H49V26.2Z" fill="#041024" />
            <path d="M14 35L75 30L63 49C55.5 52.5 42 54.5 25 53L14 35Z" fill="#F0C75E" />
            <path d="M21 38L68 33.8L65.5 37.2L22.5 40.8L21 38Z" fill="#FFF8D6" />
            <path d="M5 57C21 49.5 41 49.5 64 55.5C72 57.5 79 56.5 84 53.5C78 60.5 68 62.5 55 59.8C37 55.8 19 56.5 5 61.5V57Z" fill="#C99722" />
            <path d="M14 64.5C30 59.5 48 60.2 68 64.2C74 65.4 79.5 64.5 83 62.5C77.5 67.8 67.5 69.2 54.5 66.8C39.5 64 25.5 64.2 14 67.5V64.5Z" fill="#38BDF8" />
          </svg>
          <div style={{ display: 'flex', fontSize: 64, fontWeight: 900, letterSpacing: '-1px' }}>
            <span style={{ color: '#FFFFFF', marginRight: '14px' }}>VISION</span>
            <span style={{ color: '#F0C75E' }}>SHIPPING</span>
          </div>
        </div>

        <div
          style={{
            fontSize: 38,
            fontWeight: 800,
            color: '#E2E8F0',
            textAlign: 'center',
            maxWidth: '940px',
            lineHeight: 1.35,
            marginBottom: '28px',
          }}
        >
          Smart Sea Freight & Factory Sourcing • China ➔ Egypt • Saudi Arabia • UAE
        </div>

        <div
          style={{
            display: 'flex',
            gap: '18px',
            fontSize: 22,
            fontWeight: 700,
            color: '#7DD3FC',
          }}
        >
          <div style={{ padding: '10px 24px', borderRadius: 999, border: '2px solid rgba(56,189,248,0.55)', background: 'rgba(4,18,43,0.75)' }}>
            FCL / LCL Sea Freight
          </div>
          <div style={{ padding: '10px 24px', borderRadius: 999, border: '2px solid rgba(240,199,94,0.6)', background: 'rgba(4,18,43,0.75)', color: '#FDE68A' }}>
            3D CBM & Live Tracking
          </div>
          <div style={{ padding: '10px 24px', borderRadius: 999, border: '2px solid rgba(52,211,153,0.55)', background: 'rgba(4,18,43,0.75)', color: '#6EE7B7' }}>
            Verified China Suppliers
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
