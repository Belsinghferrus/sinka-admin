import { useState } from 'react';
import { ArrowRight, Eye, FileImage, Monitor, Smartphone } from 'lucide-react';
import { getBannerContent, getVisibleBannerButtons } from './bannerContent.js';

function PreviewArtwork({ image, alt }) {
  const [failed, setFailed] = useState(false);
  if (image && !failed) {
    return <img src={image} alt={alt} onError={() => setFailed(true)}
      className="absolute inset-0 h-full w-full object-cover object-center group-data-[mobile=true]:object-[60%_center]" />;
  }
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-stone-200 text-xs text-stone-600">
      <FileImage aria-hidden="true" className="h-6 w-6" />
      {failed ? 'Unable to load artwork' : 'Upload an image to preview'}
    </div>
  );
}

export function BannerHeroPreview({ banner, compact = false }) {
  const [mobile, setMobile] = useState(false);
  const content = getBannerContent(banner);
  const { headingLine1, headingLine2, highlightedText, description, eyebrow, showTextOverlay } = content;
  const buttons = getVisibleBannerButtons(content);

  return (
    <div className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-3 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-stone-800">
          <Eye aria-hidden="true" className="h-4 w-4 text-brand-primary" />
          Live Preview
        </div>
        <div className="inline-flex gap-0.5 rounded-md border border-stone-200 p-0.5" role="group" aria-label="Preview viewport">
          {[[false, 'Desktop'], [true, 'Mobile']].map(([value, label]) => (
            <button key={label} type="button" aria-pressed={mobile === value} onClick={() => setMobile(value)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-stone-600 hover:text-stone-900 aria-pressed:bg-stone-900 aria-pressed:text-white">
              {value
                ? <Smartphone aria-hidden="true" className="h-3 w-3" />
                : <Monitor aria-hidden="true" className="h-3 w-3" />}
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className={mobile ? 'bg-stone-100 px-3 py-4' : ''}>
        <div data-mobile={mobile}
          className={`group relative isolate mx-auto flex overflow-hidden bg-[#ebe5dd] font-['Manrope',Arial,sans-serif] text-[#371903] ${mobile
            ? 'h-[420px] w-full max-w-[235px] items-end rounded-xl border-[3px] border-stone-800 px-3 pb-7 pt-3'
            : compact ? 'min-h-64 items-center px-4 py-5' : 'min-h-80 items-center px-6 py-6 sm:px-10'}`}>
          <PreviewArtwork key={banner.image} image={banner.image} alt={banner.altText || headingLine1 || 'Hero artwork'} />
          {showTextOverlay && (
            <div aria-hidden="true" className={`pointer-events-none absolute inset-0 from-[#f8f6f2] via-[#f8f6f2]/80 to-transparent ${mobile ? 'bg-gradient-to-t' : 'w-[85%] bg-gradient-to-r'}`} />
          )}
          <div className={`relative z-10 min-w-0 wrap-anywhere ${mobile ? 'w-full max-h-full overflow-y-auto' : 'max-w-[75%]'}`}>
            {showTextOverlay && (
              <>
                {eyebrow && <p className="mb-2 text-[9px] font-bold uppercase text-[#d40e18]">{eyebrow}</p>}
                {(headingLine1 || headingLine2 || highlightedText) && (
                  <h4 className={`font-['Cormorant_Garamond',Georgia,serif] font-medium leading-[0.95] ${mobile || compact ? 'text-3xl' : 'text-4xl'}`}>
                    {headingLine1}
                    {headingLine1 && (headingLine2 || highlightedText) && <br />}
                    {headingLine2}
                    {headingLine2 && highlightedText && ' '}
                    {highlightedText && <span className="text-[#d40e18]">{highlightedText}</span>}
                  </h4>
                )}
                {description && <p className="mb-4 mt-3 max-w-sm text-[11px] leading-relaxed text-[#371903]/80">{description}</p>}
                {buttons.length > 0 && (
                  <div className={`mt-2 flex flex-wrap gap-2 ${mobile ? 'flex-col items-start' : ''}`}>
                    {buttons.map(({ key, label }) => (
                      <span key={key} className={`inline-flex max-w-full items-center gap-2 border px-2.5 py-1.5 text-[10px] font-semibold ${key === 'primaryButton'
                        ? 'border-[#d40e18] bg-[#d40e18] text-white' : 'border-[#371903]/30 bg-transparent'}`}>
                        {label}
                        {key === 'primaryButton' && <ArrowRight aria-hidden="true" className="h-3 w-3 shrink-0" />}
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
            <div aria-label="Preview slide 01" className="mt-7 flex items-center gap-2 text-[9px] font-semibold tabular-nums">
              <span>01</span><span aria-hidden="true" className="h-px w-8 bg-[#d40e18]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BannerHeroPreview;
