// A settings snapshot is a map of sourceKey -> { status: 'published', value }.
// Referenced values fail closed until both the rule and its source are published.
function resolvePublishedValue(item, settings) {
  if (!item.sourceKey) return item.value;
  const source = settings && Object.hasOwn(settings, item.sourceKey) ? settings[item.sourceKey] : null;
  return source?.status === 'published' ? source.value : undefined;
}

function displayable(value) {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value)) || typeof value === 'boolean';
}

export function getPublishedDocument(document, settings = {}) {
  if (!document || document.status !== 'published') return null;
  return {
    ...document,
    sections: (document.sections || [])
      .filter((section) => section.status === 'published')
      .map((section, index) => ({
        ...section,
        number: String(index + 1).padStart(2, '0'),
        regulations: (section.regulations || [])
          .filter((rule) => rule.status === 'published')
          .flatMap((rule) => {
            if (!rule.sourceKey) return [rule];
            const value = resolvePublishedValue(rule, settings);
            return !displayable(value) || typeof rule.text !== 'string' ? [] : [{ ...rule, text: rule.text.replaceAll('{value}', String(value)) }];
          }),
        configuration: (section.configuration || [])
          .filter((item) => item.status === 'published')
          .flatMap((item) => {
            const value = resolvePublishedValue(item, settings);
            return !displayable(value) ? [] : [{ ...item, value: String(value) }];
          }),
        visual: section.visualStatus === 'published' ? section.visual : null,
        visualContent: section.visualStatus === 'published' ? section.visualContent : null,
        critical: section.critical?.status === 'published' ? section.critical.text : null,
        // Preview-only placeholders are filtered by the UI separately.
      })),
  };
}
