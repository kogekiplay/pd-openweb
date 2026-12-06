import styled, { keyframes } from 'styled-components';

const borderBeamAnimation = keyframes`
  100% {
    offset-distance: 100%;
  }
`;

export const MarkdownWithCSS = styled.div`
   {
    -ms-text-size-adjust: 100%;
    -webkit-text-size-adjust: 100%;
    margin: 0;
    color: var(--color-text-primary);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif,
      'Apple Color Emoji', 'Segoe UI Emoji';
    font-size: var(--font-md);
    line-height: 1.5;
    word-wrap: break-word;
    scroll-behavior: auto !important;
  }

  .octicon {
    display: inline-block;
    fill: currentColor;
    vertical-align: text-bottom;
  }

  h1:hover .anchor .octicon-link:before,
  h2:hover .anchor .octicon-link:before,
  h3:hover .anchor .octicon-link:before,
  h4:hover .anchor .octicon-link:before,
  h5:hover .anchor .octicon-link:before,
  h6:hover .anchor .octicon-link:before {
    width: 16px;
    height: 16px;
    content: ' ';
    display: inline-block;
    background-color: currentColor;
    -webkit-mask-image: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' version='1.1' aria-hidden='true'><path fill-rule='evenodd' d='M7.775 3.275a.75.75 0 001.06 1.06l1.25-1.25a2 2 0 112.83 2.83l-2.5 2.5a2 2 0 01-2.83 0 .75.75 0 00-1.06 1.06 3.5 3.5 0 004.95 0l2.5-2.5a3.5 3.5 0 00-4.95-4.95l-1.25 1.25zm-4.69 9.64a2 2 0 010-2.83l2.5-2.5a2 2 0 012.83 0 .75.75 0 001.06-1.06 3.5 3.5 0 00-4.95 0l-2.5 2.5a3.5 3.5 0 004.95 4.95l1.25-1.25a.75.75 0 00-1.06-1.06l-1.25 1.25a2 2 0 01-2.83 0z'></path></svg>");
    mask-image: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' version='1.1' aria-hidden='true'><path fill-rule='evenodd' d='M7.775 3.275a.75.75 0 001.06 1.06l1.25-1.25a2 2 0 112.83 2.83l-2.5 2.5a2 2 0 01-2.83 0 .75.75 0 00-1.06 1.06 3.5 3.5 0 004.95 0l2.5-2.5a3.5 3.5 0 00-4.95-4.95l-1.25 1.25zm-4.69 9.64a2 2 0 010-2.83l2.5-2.5a2 2 0 012.83 0 .75.75 0 001.06-1.06 3.5 3.5 0 00-4.95 0l-2.5 2.5a3.5 3.5 0 004.95 4.95l1.25-1.25a.75.75 0 00-1.06-1.06l-1.25 1.25a2 2 0 01-2.83 0z'></path></svg>");
  }

  details,
  figcaption,
  figure {
    display: block;
  }

  summary {
    display: list-item;
  }

  [hidden] {
    display: none !important;
  }

  a {
    background-color: transparent;
    color: var(--color-link);
    text-decoration: none;
  }

  abbr[title] {
    border-bottom: none;
    -webkit-text-decoration: underline dotted;
    text-decoration: underline dotted;
  }

  b,
  strong {
    font-weight: 600;
  }

  dfn {
    font-style: italic;
  }

  h1 {
    margin: 0.67em 0;
    font-weight: 600;
    padding-bottom: 0.3em;
    font-size: 2em;
    border-bottom: 1px solid var(--color-border-secondary);
  }

  mark {
    background-color: var(--color-warning-bg);
    color: var(--color-text-primary);
  }

  small {
    font-size: 90%;
  }

  sub,
  sup {
    font-size: 75%;
    line-height: 0;
    position: relative;
    vertical-align: baseline;
  }

  sub {
    bottom: -0.25em;
  }

  sup {
    top: -0.5em;
  }

  img {
    border-style: none;
    max-width: 360px;
    max-height: 120px;
    margin-bottom: var(--space-2);
    box-sizing: content-box;
  }

  code,
  kbd,
  pre,
  samp {
    font-family: monospace;
    font-size: 1em;
  }

  figure {
    margin: 1em 2.5rem;
  }

  hr {
    border: none;
    border-bottom: 1px solid var(--color-border-primary);
    margin: var(--space-8) 0;
  }

  input {
    font: inherit;
    margin: 0;
    overflow: visible;
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
  }

  [type='button'],
  [type='reset'],
  [type='submit'] {
    -webkit-appearance: button;
    appearance: button;
  }

  [type='checkbox'],
  [type='radio'] {
    box-sizing: border-box;
    padding: 0;
  }

  [type='number']::-webkit-inner-spin-button,
  [type='number']::-webkit-outer-spin-button {
    height: auto;
  }

  [type='search']::-webkit-search-cancel-button,
  [type='search']::-webkit-search-decoration {
    -webkit-appearance: none;
    appearance: none;
  }

  ::-webkit-input-placeholder {
    color: inherit;
    opacity: 0.54;
  }

  ::-webkit-file-upload-button {
    -webkit-appearance: button;
    appearance: button;
    font: inherit;
  }

  a:hover {
    text-decoration: underline;
  }

  a[href]:hover {
    color: var(--color-link-hover);
  }

  ::placeholder {
    color: var(--color-text-tertiary);
    opacity: 1;
  }

  hr::before {
    display: table;
    content: '';
  }

  hr::after {
    display: table;
    clear: both;
    content: '';
  }

  table {
    border-spacing: 0;
    border-collapse: collapse;
    display: block;
    width: max-content;
    max-width: 100%;
    overflow: auto;
  }

  td,
  th {
    padding: 0;
  }

  details summary {
    cursor: pointer;
  }

  a:focus,
  [role='button']:focus,
  input[type='radio']:focus,
  input[type='checkbox']:focus {
    outline: 2px solid var(--color-primary-focus);
    outline-offset: -2px;
    box-shadow: none;
  }

  a:focus:not(:focus-visible),
  [role='button']:focus:not(:focus-visible),
  input[type='radio']:focus:not(:focus-visible),
  input[type='checkbox']:focus:not(:focus-visible) {
    outline: solid 1px transparent;
  }

  a:focus-visible,
  [role='button']:focus-visible,
  input[type='radio']:focus-visible,
  input[type='checkbox']:focus-visible {
    outline: 2px solid var(--color-primary-focus);
    outline-offset: -2px;
    box-shadow: none;
  }

  a:not([class]):focus,
  a:not([class]):focus-visible,
  input[type='radio']:focus,
  input[type='radio']:focus-visible,
  input[type='checkbox']:focus,
  input[type='checkbox']:focus-visible {
    outline-offset: 0;
  }

  kbd {
    display: inline-block;
    padding: 0.25rem;
    font: 11px ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono, monospace;
    line-height: 10px;
    color: var(--color-text-primary);
    vertical-align: middle;
    background-color: var(--color-background-secondary);
    border: solid 1px var(--color-border-secondary);
    border-bottom-color: var(--color-border-secondary);
    border-radius: var(--radius-md);
    box-shadow: inset 0 -1px 0 var(--color-border-secondary);
  }

  h1,
  h2,
  h3,
  h4,
  h5,
  h6 {
    margin-top: 1.2rem;
    margin-bottom: 0.8rem;
    font-weight: 600;
    line-height: 1.25;
  }

  h2 {
    font-weight: 600;
    padding-bottom: 0.3em;
    font-size: 1.3em;
    border-bottom: 1px solid var(--color-border-secondary);
  }

  h3 {
    font-weight: 600;
    font-size: 1.2em;
  }

  h4 {
    font-weight: 600;
    font-size: 1.1em;
  }

  h5 {
    font-weight: 600;
    font-size: 1em;
  }

  h6 {
    font-weight: 600;
    font-size: 0.6em;
    color: var(--color-text-secondary);
  }

  p {
    margin-top: 0;
    margin-bottom: 10px;
  }

  blockquote {
    margin: 0;
    padding: 0 1em;
    color: var(--color-text-secondary);
    border-left: 0.25em solid var(--color-border-primary);
  }

  ul,
  ol {
    margin-top: 0;
    margin-bottom: 0;
    padding-left: 2em;
  }

  li {
    list-style: initial;
  }

  /* 强制显示有序列表序号，覆盖全局重置 */
  ol {
    list-style-type: decimal !important;
  }

  ol li {
    list-style-type: decimal !important;
    display: list-item !important;
  }

  ol ol,
  ul ol {
    list-style-type: lower-roman;
  }

  ul ul ol,
  ul ol ol,
  ol ul ol,
  ol ol ol {
    list-style-type: lower-alpha;
  }

  dd {
    margin-left: 0;
  }

  tt,
  code,
  samp {
    font-family: ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono, monospace;
    font-size: var(--font-xs);
  }

  pre {
    margin-top: 0;
    margin-bottom: 0;
    font-family: ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, Liberation Mono, monospace;
    font-size: var(--font-xs);
    word-wrap: normal;
    overflow: hidden;
  }

  .octicon {
    display: inline-block;
    overflow: visible !important;
    vertical-align: text-bottom;
    fill: currentColor;
  }

  input::-webkit-outer-spin-button,
  input::-webkit-inner-spin-button {
    margin: 0;
    -webkit-appearance: none;
    appearance: none;
  }

  .mr-2 {
    margin-right: 0.5rem !important;
  }

  .markdown-body::before {
    display: table;
    content: '';
  }

  .markdown-body::after {
    display: table;
    clear: both;
    content: '';
  }

  > *:first-child {
    margin-top: 0 !important;
  }

  > *:last-child {
    margin-bottom: 0 !important;
  }

  a:not([href]) {
    color: inherit;
    text-decoration: none;
  }

  .absent {
    color: var(--color-error-text);
  }

  .anchor {
    float: left;
    padding-right: 0.25rem;
    margin-left: -20px;
    line-height: 1;
  }

  .anchor:focus {
    outline: none;
  }

  p,
  blockquote,
  ul,
  ol,
  dl,
  table,
  pre,
  details {
    margin-top: 0;
    margin-bottom: 1rem;
  }

  blockquote > :first-child {
    margin-top: 0;
  }

  blockquote > :last-child {
    margin-bottom: 0;
  }

  h1 .octicon-link,
  h2 .octicon-link,
  h3 .octicon-link,
  h4 .octicon-link,
  h5 .octicon-link,
  h6 .octicon-link {
    color: var(--color-text-primary);
    vertical-align: middle;
    visibility: hidden;
  }

  h1:hover .anchor,
  h2:hover .anchor,
  h3:hover .anchor,
  h4:hover .anchor,
  h5:hover .anchor,
  h6:hover .anchor {
    text-decoration: none;
  }

  h1:hover .anchor .octicon-link,
  h2:hover .anchor .octicon-link,
  h3:hover .anchor .octicon-link,
  h4:hover .anchor .octicon-link,
  h5:hover .anchor .octicon-link,
  h6:hover .anchor .octicon-link {
    visibility: visible;
  }

  h1 tt,
  h1 code,
  h2 tt,
  h2 code,
  h3 tt,
  h3 code,
  h4 tt,
  h4 code,
  h5 tt,
  h5 code,
  h6 tt,
  h6 code {
    padding: 0 0.2em;
    font-size: inherit;
  }

  summary h1,
  summary h2,
  summary h3,
  summary h4,
  summary h5,
  summary h6 {
    display: inline-block;
  }

  summary h1 .anchor,
  summary h2 .anchor,
  summary h3 .anchor,
  summary h4 .anchor,
  summary h5 .anchor,
  summary h6 .anchor {
    margin-left: -40px;
  }

  summary h1,
  summary h2 {
    padding-bottom: 0;
    border-bottom: 0;
  }

  ul.no-list,
  ol.no-list {
    padding: 0;
    list-style-type: none;
  }

  ol[type='a s'] {
    list-style-type: lower-alpha;
  }

  ol[type='A s'] {
    list-style-type: upper-alpha;
  }

  ol[type='i s'] {
    list-style-type: lower-roman;
  }

  ol[type='I s'] {
    list-style-type: upper-roman;
  }

  ol[type='1'] {
    list-style-type: decimal;
  }

  div > ol:not([type]) {
    list-style-type: decimal;
  }

  ul ul,
  ul ol,
  ol ol,
  ol ul {
    margin-top: 0;
    margin-bottom: 0;
  }

  li > p {
    margin-top: 1rem;
  }

  li + li {
    margin-top: 0.25em;
  }

  dl {
    padding: 0;
  }

  dl dt {
    padding: 0;
    margin-top: 1rem;
    font-size: 1em;
    font-style: italic;
    font-weight: 600;
  }

  dl dd {
    padding: 0 1rem;
    margin-bottom: 1rem;
  }

  table th {
    font-weight: 600;
  }

  table th,
  table td {
    padding: 6px 13px;
    border: 1px solid var(--color-border-primary);
    min-width: 100px;
  }

  table td > :last-child {
    margin-bottom: 0;
  }

  table tr {
    background-color: var(--color-background-primary);
    border-top: 1px solid var(--color-border-secondary);
  }

  table tr:nth-child(2n) {
    background-color: var(--color-background-secondary);
  }

  table img {
    background-color: transparent;
  }

  img[align='right'] {
    padding-left: var(--space-5);
  }

  img[align='left'] {
    padding-right: var(--space-5);
  }

  .emoji {
    max-width: none;
    vertical-align: text-top;
    background-color: transparent;
  }

  span.frame {
    display: block;
    overflow: hidden;
  }

  span.frame > span {
    display: block;
    float: left;
    width: auto;
    padding: 7px;
    margin: 13px 0 0;
    overflow: hidden;
    border: 1px solid var(--color-border-primary);
  }

  span.frame span img {
    display: block;
    float: left;
  }

  span.frame span span {
    display: block;
    padding: 5px 0 0;
    clear: both;
    color: var(--color-text-primary);
  }

  span.align-center {
    display: block;
    overflow: hidden;
    clear: both;
  }

  span.align-center > span {
    display: block;
    margin: 13px auto 0;
    overflow: hidden;
    text-align: center;
  }

  span.align-center span img {
    margin: 0 auto;
    text-align: center;
  }

  span.align-right {
    display: block;
    overflow: hidden;
    clear: both;
  }

  span.align-right > span {
    display: block;
    margin: 13px 0 0;
    overflow: hidden;
    text-align: right;
  }

  span.align-right span img {
    margin: 0;
    text-align: right;
  }

  span.float-left {
    display: block;
    float: left;
    margin-right: 13px;
    overflow: hidden;
  }

  span.float-left span {
    margin: 13px 0 0;
  }

  span.float-right {
    display: block;
    float: right;
    margin-left: 13px;
    overflow: hidden;
  }

  span.float-right > span {
    display: block;
    margin: 13px auto 0;
    overflow: hidden;
    text-align: right;
  }

  code,
  tt {
    padding: 0.2em 0.4em;
    margin: 0;
    font-size: 85%;
    white-space: break-spaces;
    background-color: var(--color-background-tertiary);
    border-radius: var(--radius-md);
  }

  code br,
  tt br {
    display: none;
  }

  del code {
    text-decoration: inherit;
  }

  samp {
    font-size: 85%;
  }

  pre code {
    font-size: 100%;
  }

  pre > code {
    padding: 0;
    margin: 0;
    word-break: normal;
    white-space: pre;
    background: transparent;
    border: 0;
  }

  .highlight {
    margin-bottom: 1rem;
  }

  .highlight pre {
    margin-bottom: 0;
    word-break: normal;
  }

  .highlight pre,
  pre {
    padding: 0.7rem;
    overflow: scroll;
    font-size: 85%;
    line-height: 1.45;
    color: var(--color-text-primary);
    background-color: var(--color-background-secondary);
    border-radius: var(--radius-md);
  }

  pre code,
  pre tt {
    display: inline;
    max-width: auto;
    padding: 0;
    margin: 0;
    overflow: visible;
    line-height: inherit;
    word-wrap: normal;
    background-color: transparent;
    border: 0;
  }

  .csv-data td,
  .csv-data th {
    padding: 5px;
    overflow: hidden;
    font-size: var(--font-xs);
    line-height: 1;
    text-align: left;
    white-space: nowrap;
  }

  .csv-data .blob-num {
    padding: 10px 0.5rem 9px;
    text-align: right;
    background: var(--color-background-primary);
    border: 0;
  }

  .csv-data tr {
    border-top: 0;
  }

  .csv-data th {
    font-weight: 600;
    background: var(--color-background-secondary);
    border-top: 0;
  }

  [data-footnote-ref]::before {
    content: '[';
  }

  [data-footnote-ref]::after {
    content: ']';
  }

  .footnotes {
    font-size: var(--font-xs);
    color: var(--color-text-secondary);
    border-top: 1px solid var(--color-border-primary);
  }

  .footnotes ol {
    padding-left: 1rem;
  }

  .footnotes ol ul {
    display: inline-block;
    padding-left: 1rem;
    margin-top: 1rem;
  }

  .footnotes li {
    position: relative;
  }

  .footnotes li:target::before {
    position: absolute;
    top: calc(0.5rem * -1);
    right: calc(0.5rem * -1);
    bottom: calc(0.5rem * -1);
    left: calc(1.5rem * -1);
    pointer-events: none;
    content: '';
    border: 2px solid var(--color-primary-focus);
    border-radius: var(--radius-md);
  }

  .footnotes li:target {
    color: var(--color-text-primary);
  }

  .footnotes .data-footnote-backref g-emoji {
    font-family: monospace;
  }

  .pl-c {
    color: var(--color-text-secondary);
  }

  .pl-c1,
  .pl-s .pl-v {
    color: var(--color-primary-text);
  }

  .pl-e,
  .pl-en {
    color: var(--color-mingo);
  }

  .pl-smi,
  .pl-s .pl-s1 {
    color: var(--color-text-primary);
  }

  .pl-ent {
    color: var(--color-primary-text);
  }

  .pl-k {
    color: var(--color-error-text);
  }

  .pl-s,
  .pl-pds,
  .pl-s .pl-pse .pl-s1,
  .pl-sr,
  .pl-sr .pl-cce,
  .pl-sr .pl-sre,
  .pl-sr .pl-sra {
    color: var(--color-link);
  }

  .pl-v,
  .pl-smw {
    color: var(--color-warning-text);
  }

  .pl-bu {
    color: var(--color-error-text);
  }

  .pl-ii {
    color: var(--color-white);
    background-color: var(--color-error-solid);
  }

  .pl-c2 {
    color: var(--color-white);
    background-color: var(--color-error-solid);
  }

  .pl-sr .pl-cce {
    font-weight: bold;
    color: var(--color-success-text);
  }

  .pl-ml {
    color: var(--color-warning-text);
  }

  .pl-mh,
  .pl-mh .pl-en,
  .pl-ms {
    font-weight: bold;
    color: var(--color-primary-text);
  }

  .pl-mi {
    font-style: italic;
    color: var(--color-text-primary);
  }

  .pl-mb {
    font-weight: bold;
    color: var(--color-text-primary);
  }

  .pl-md {
    color: var(--color-error-text);
    background-color: var(--color-error-bg);
  }

  .pl-mi1 {
    color: var(--color-success-text);
    background-color: var(--color-success-bg);
  }

  .pl-mc {
    color: var(--color-warning-text);
    background-color: var(--color-warning-bg);
  }

  .pl-mi2 {
    color: var(--color-white);
    background-color: var(--color-primary-solid);
  }

  .pl-mdr {
    font-weight: bold;
    color: var(--color-mingo);
  }

  .pl-ba {
    color: var(--color-text-secondary);
  }

  .pl-sg {
    color: var(--color-text-tertiary);
  }

  .pl-corl {
    text-decoration: underline;
    color: var(--color-link);
  }

  [role='button']:focus:not(:focus-visible),
  [role='tabpanel'][tabindex='0']:focus:not(:focus-visible),
  button:focus:not(:focus-visible),
  summary:focus:not(:focus-visible),
  a:focus:not(:focus-visible) {
    outline: none;
    box-shadow: none;
  }

  [tabindex='0']:focus:not(:focus-visible),
  details-dialog:focus:not(:focus-visible) {
    outline: none;
  }

  g-emoji {
    display: inline-block;
    min-width: 1ch;
    font-family: 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol';
    font-size: 1em;
    font-style: normal !important;
    font-weight: 400;
    line-height: 1;
    vertical-align: -0.075em;
  }

  g-emoji img {
    width: 1em;
    height: 1em;
  }

  .task-list-item {
    list-style-type: none;
  }

  .task-list-item label {
    font-weight: 400;
  }

  .task-list-item.enabled label {
    cursor: pointer;
  }

  .task-list-item + .task-list-item {
    margin-top: 0.25rem;
  }

  .task-list-item .handle {
    display: none;
  }

  .task-list-item-checkbox {
    margin: 0 0.2em 0.25em -1.4em;
    vertical-align: middle;
  }

  ul:dir(rtl) .task-list-item-checkbox {
    margin: 0 -1.6em 0.25em 0.2em;
  }

  ol:dir(rtl) .task-list-item-checkbox {
    margin: 0 -1.6em 0.25em 0.2em;
  }

  .contains-task-list:hover .task-list-item-convert-container,
  .contains-task-list:focus-within .task-list-item-convert-container {
    display: block;
    width: auto;
    height: 24px;
    overflow: visible;
    clip: auto;
  }

  ::-webkit-calendar-picker-indicator {
    filter: invert(50%);
  }

  .markdown-alert {
    padding: 0.5rem 1rem;
    margin-bottom: 1rem;
    color: inherit;
    border-left: 0.25em solid var(--color-border-primary);
  }

  .markdown-alert > :first-child {
    margin-top: 0;
  }

  .markdown-alert > :last-child {
    margin-bottom: 0;
  }

  .markdown-alert .markdown-alert-title {
    display: flex;
    font-weight: 500;
    align-items: center;
    line-height: 1;
  }

  .markdown-alert.markdown-alert-note {
    border-left-color: var(--color-info);
  }

  .markdown-alert.markdown-alert-note .markdown-alert-title {
    color: var(--color-link);
  }

  .markdown-alert.markdown-alert-important {
    border-left-color: var(--color-mingo);
  }

  .markdown-alert.markdown-alert-important .markdown-alert-title {
    color: var(--color-primary-text);
  }

  .markdown-alert.markdown-alert-warning {
    border-left-color: var(--color-warning);
  }

  .markdown-alert.markdown-alert-warning .markdown-alert-title {
    color: var(--color-warning-text);
  }

  .markdown-alert.markdown-alert-tip {
    border-left-color: var(--color-success);
  }

  .markdown-alert.markdown-alert-tip .markdown-alert-title {
    color: var(--color-success-text);
  }

  .markdown-alert.markdown-alert-caution {
    border-left-color: var(--color-error);
  }

  .markdown-alert.markdown-alert-caution .markdown-alert-title {
    color: var(--color-error-text);
  }

  > *:first-child > .heading-element:first-child {
    margin-top: 0 !important;
  }
  code[class*='language-'],
  pre[class*='language-'] {
    color: var(--color-text-primary);
    background: none;
    font-family: Consolas, Monaco, 'Andale Mono', 'Ubuntu Mono', monospace;
    font-size: 1em;
    text-align: left;
    white-space: pre;
    word-spacing: normal;
    word-break: normal;
    word-wrap: normal;
    line-height: 1.5;

    -moz-tab-size: 4;
    -o-tab-size: 4;
    tab-size: 4;

    -webkit-hyphens: none;
    -moz-hyphens: none;
    -ms-hyphens: none;
    hyphens: none;
  }

  /* Code blocks */
  pre[class*='language-'] {
    position: relative;
    border-left: 10px solid var(--color-primary);
    box-shadow: -1px 0 0 0 var(--color-primary), 0 0 0 1px var(--color-border-primary);
    background-color: var(--color-background-secondary);
    background-image: linear-gradient(transparent 50%, var(--color-primary-transparent-light) 50%);
    background-size: 3em 3em;
    background-origin: content-box;
    background-attachment: local;
    margin: 0.5em 0;
    padding: 0 1em;
  }

  pre[class*='language-'] > code {
    display: block;
  }

  /* Inline code */
  :not(pre) > code[class*='language-'] {
    position: relative;
    padding: 0.2em;
    border-radius: var(--radius-xs);
    color: var(--color-error-text);
    border: 1px solid var(--color-border-secondary);
    display: inline;
    white-space: normal;
    background-color: var(--color-background-secondary);
    -webkit-box-sizing: border-box;
    -moz-box-sizing: border-box;
    box-sizing: border-box;
  }

  .token.comment,
  .token.block-comment,
  .token.prolog,
  .token.doctype,
  .token.cdata {
    color: var(--color-text-tertiary);
  }

  .token.punctuation {
    color: var(--color-text-secondary);
  }

  .token.property,
  .token.tag,
  .token.boolean,
  .token.number,
  .token.function-name,
  .token.constant,
  .token.symbol,
  .token.deleted {
    color: var(--color-error-text);
  }

  .token.selector,
  .token.attr-name,
  .token.string,
  .token.char,
  .token.function,
  .token.builtin,
  .token.inserted {
    color: var(--color-success-text);
  }

  .token.operator,
  .token.entity,
  .token.url,
  .token.variable {
    color: var(--color-warning-text);
    background: transparent;
  }

  .token.atrule,
  .token.attr-value,
  .token.keyword,
  .token.class-name {
    color: var(--color-primary-text);
  }

  .token.regex,
  .token.important {
    color: var(--color-warning-text);
  }

  .language-css .token.string,
  .style .token.string {
    color: var(--color-warning-text);
    background: transparent;
  }

  .token.important {
    font-weight: normal;
  }

  .token.bold {
    font-weight: bold;
  }

  .token.italic {
    font-style: italic;
  }

  .token.entity {
    cursor: help;
  }

  .token.namespace {
    opacity: 0.7;
  }

  .border-beam {
    position: absolute;
    inset: 0;
    pointer-events: none;
    border: calc(var(--border-width, 1.5px)) solid transparent;
    border-radius: inherit;
    -webkit-mask-clip: padding-box, border-box !important;
    mask-clip: padding-box, border-box !important;
    -webkit-mask-composite: source-in, xor !important;
    mask-composite: intersect !important;
    -webkit-mask: linear-gradient(transparent, transparent), linear-gradient(white, white);
    mask: linear-gradient(transparent, transparent), linear-gradient(white, white);
    will-change: auto;
    &::after {
      content: '';
      position: absolute;
      aspect-ratio: 1/1;
      width: calc(var(--size, 120px));
      background: linear-gradient(to left, var(--color-from, var(--color-mingo-transparent)), var(--color-to, var(--color-mingo)), transparent);
      offset-anchor: calc(var(--anchor, 90)) 50%;
      offset-path: rect(0 auto auto 0 round calc(var(--size, 120px)));
      animation: ${borderBeamAnimation} calc(var(--duration, 6s)) infinite linear;
      animation-delay: calc(var(--delay, 0s));
      will-change: auto;
    }
  }

  // 自定义部分
  .infor {
    color: var(--adm-color-primary);
    cursor: pointer;
  }

  &.isMobile {
    table th,
    table td {
     min-width: 100px;
     max-width: 200px;
    }
  }
`;

export default MarkdownWithCSS;
