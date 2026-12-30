// Two color schemes for code blocks, with hues taken from Xcode's default light and dark themes:
// keywords magenta, strings red, numbers blue, types cyan, comments gray.
// Only foreground colors are set here; the background is controlled by --vp-code-block-bg in
// the stylesheet.

function theme(name, type, c) {
  return {
    name,
    type,
    colors: {
      'editor.foreground': c.plain,
      'editor.background': c.bg,
    },
    tokenColors: [
      { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: c.comment } },
      {
        scope: ['keyword', 'storage', 'storage.type', 'storage.modifier', 'keyword.operator.new',
          'keyword.operator.expression', 'keyword.control', 'constant.language', 'variable.language'],
        settings: { foreground: c.keyword },
      },
      { scope: ['keyword.operator', 'punctuation'], settings: { foreground: c.plain } },
      {
        scope: ['string', 'string.quoted', 'string.template', 'punctuation.definition.string'],
        settings: { foreground: c.string },
      },
      { scope: ['string.regexp', 'constant.character.escape'], settings: { foreground: c.string } },
      { scope: ['constant.numeric'], settings: { foreground: c.number } },
      {
        scope: ['entity.name.type', 'entity.name.class', 'support.class', 'support.type',
          'entity.other.inherited-class', 'variable.other.constant.object'],
        settings: { foreground: c.type },
      },
      {
        scope: ['entity.name.function', 'support.function', 'meta.function-call entity.name.function'],
        settings: { foreground: c.func },
      },
      {
        scope: ['variable.other.property', 'support.variable.property', 'meta.object-literal.key',
          'variable.other.object.property'],
        settings: { foreground: c.property },
      },
      { scope: ['variable', 'variable.parameter', 'variable.other'], settings: { foreground: c.plain } },
      // Keys in JSON and YAML
      {
        scope: ['support.type.property-name', 'entity.name.tag'],
        settings: { foreground: c.type },
      },
      { scope: ['entity.other.attribute-name'], settings: { foreground: c.func } },
      // Markdown and diff
      { scope: ['markup.heading', 'markup.bold'], settings: { foreground: c.keyword } },
      { scope: ['markup.inserted'], settings: { foreground: c.func } },
      { scope: ['markup.deleted'], settings: { foreground: c.string } },
    ],
  };
}

export const codeLight = theme('nacre-light', 'light', {
  bg: '#f3f4f8',
  plain: '#11131a',
  comment: '#767c91',
  keyword: '#7c3aed',
  string: '#be123c',
  number: '#b45309',
  type: '#0369a1',
  func: '#047857',
  property: '#11131a',
});

export const codeDark = theme('nacre-dark', 'dark', {
  bg: '#11131f',
  plain: '#eceef6',
  comment: '#6b728e',
  keyword: '#c4a7ff',
  string: '#fda4af',
  number: '#fcd34d',
  type: '#6ee7f9',
  func: '#86efac',
  property: '#eceef6',
});
