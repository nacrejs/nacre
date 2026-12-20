// Intl.PluralRules: cardinal & ordinal plural categories and Safari WebView comparison.
import { intlRunCase } from './intl-number-cases.js';
import { intlPluralCases } from './intl-plural-cases.js';
import { compareWithWebPage } from './intl-compare.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepIntlPlural(ctx) {
  const { assert } = ctx;
  const host = ctx.section('Intl.PluralRules：和网页里的 Intl 逐条比对', 44);
  console.log('  --- Intl.PluralRules ---');

  const status = new UILabel();
  status.frame = new CGRect(16, 8, 340, 28);
  status.font = UIFont.systemFontOfSize(13);
  status.textColor = UIColor.secondaryLabelColor;
  status.text = '还没开始比对';
  host.addSubview(status);

  const literal = (/** @type {string} */ label, /** @type {() => unknown} */ fn,
                   /** @type {string} */ expected) => assert(label, intlRunCase(fn), expected);

  literal('Intl.PluralRules 是函数', () => typeof Intl.PluralRules, 'function');
  literal('不带 new 调用抛 TypeError', () => /** @type {any} */ (Intl.PluralRules)(), '抛 TypeError');
  literal('en-US cardinal: 0 -> other', () => new Intl.PluralRules('en-US').select(0), 'other');
  literal('en-US cardinal: 1 -> one', () => new Intl.PluralRules('en-US').select(1), 'one');
  literal('en-US cardinal: 2 -> other', () => new Intl.PluralRules('en-US').select(2), 'other');
  literal('en-US cardinal 1.0 (minFraction=1) -> other',
          () => new Intl.PluralRules('en-US', { minimumFractionDigits: 1 }).select(1), 'other');
  literal('en-US ordinal: 1/2/3/4/11/21/22/23',
          () => [1, 2, 3, 4, 11, 21, 22, 23].map((n) => new Intl.PluralRules('en-US', { type: 'ordinal' }).select(n)).join(','),
          'one,two,few,other,other,one,two,few');
  literal('ru-RU cardinal: 1/2/5/21',
          () => [1, 2, 5, 21].map((n) => new Intl.PluralRules('ru-RU').select(n)).join(','),
          'one,few,many,one');
  literal('ar-EG cardinal: 0/1/2/3/11/100',
          () => [0, 1, 2, 3, 11, 100].map((n) => new Intl.PluralRules('ar-EG').select(n)).join(','),
          'zero,one,two,few,many,other');
  literal('zh-CN cardinal: 0/1/2 -> other',
          () => [0, 1, 2].map((n) => new Intl.PluralRules('zh-CN').select(n)).join(','),
          'other,other,other');
  literal('resolvedOptions 默认键与值',
          () => new Intl.PluralRules('en-US').resolvedOptions(),
          '{"locale":"en-US","type":"cardinal","notation":"standard","minimumIntegerDigits":1,' +
          '"minimumFractionDigits":0,"maximumFractionDigits":3,' +
          '"pluralCategories":["one","other"],"roundingIncrement":1,' +
          '"roundingMode":"halfExpand","roundingPriority":"auto","trailingZeroDisplay":"auto"}');
  literal('supportedLocalesOf 过滤无效地区',
          () => Intl.PluralRules.supportedLocalesOf(['xx-YY', 'en-US']),
          '["en-US"]');
  literal('不支持的 type 抛 RangeError',
          () => new Intl.PluralRules('en-US', { type: /** @type {any} */ ('bad') }),
          '抛 RangeError');
  literal('selectRange 明确不支持，抛 TypeError',
          () => /** @type {any} */ (new Intl.PluralRules('en-US')).selectRange(1, 2),
          '抛 TypeError');

  compareWithWebPage({
    assert,
    host,
    status,
    name: 'Intl.PluralRules',
    casesFn: intlPluralCases,
    classify: (label) => ({ key: label.split('|')[0] }),
    after: ctx.quiet,
  });
}
