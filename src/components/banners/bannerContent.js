export function isSafeBannerLink(value) {
  if (typeof value !== 'string') return false;
  const link = value.trim();
  if (!link || link.includes('\\') || Array.from(link).some((char) => char <= ' ' || char === '\x7f')) return false;
  if (link.startsWith('/')) return !link.startsWith('//');
  if (!/^https?:\/\/[^/]/i.test(link)) return false;
  try {
    const url = new URL(link);
    return Boolean(url.hostname && !url.username && !url.password);
  } catch {
    return false;
  }
}

export const HERO_FIELDS = [
  { name: 'headingLine1', label: 'Heading first line', limit: 150, placeholder: 'Live Beautifully.' },
  { name: 'headingLine2', label: 'Heading second line', limit: 150, placeholder: 'Live' },
  { name: 'highlightedText', label: 'Highlighted heading text', limit: 100, placeholder: 'Sinka.', help: 'Appears in Sinka brand red, after the second line.' },
  { name: 'description', label: 'Description', limit: 300, placeholder: 'Introduce the collection in a sentence or two.', multiline: true },
];

export function getBannerContent(banner = {}) {
  const headingLine1 = banner.headingLine1 ?? banner.title ?? '';
  const headingLine2 = banner.headingLine2 ?? '';
  const highlightedText = banner.highlightedText ?? '';
  const description = banner.description ?? banner.subtitle ?? '';
  const eyebrow = banner.eyebrow ?? '';
  const label = banner.ctaText ?? '';
  const link = isSafeBannerLink(banner.ctaLink) ? banner.ctaLink : '';
  const blank = { label: '', link: '', isVisible: false };
  const primaryButton = { ...blank, ...(banner.primaryButton ?? { label, link, isVisible: Boolean(label && link) }) };
  const secondaryButton = { ...blank, ...banner.secondaryButton };
  const showTextOverlay = banner.showTextOverlay ?? Boolean(
    headingLine1 || headingLine2 || highlightedText || description || eyebrow ||
    primaryButton.isVisible || secondaryButton.isVisible
  );
  return { headingLine1, headingLine2, highlightedText, description, eyebrow, primaryButton, secondaryButton, showTextOverlay };
}

export function getVisibleBannerButtons(content) {
  if (!content.showTextOverlay) return [];
  return ['primaryButton', 'secondaryButton'].flatMap((key) => {
    const button = content[key];
    return button.isVisible && button.label.trim() && isSafeBannerLink(button.link)
      ? [{ ...button, link: button.link.trim(), key }]
      : [];
  });
}
