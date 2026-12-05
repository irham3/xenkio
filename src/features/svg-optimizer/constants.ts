import type { SvgoPlugin } from './types';

export const DEFAULT_PLUGINS: SvgoPlugin[] = [
    {
        name: 'removeDoctype',
        label: 'Remove DOCTYPE',
        description: 'Removes the DOCTYPE declaration',
        enabled: true,
    },
    {
        name: 'removeXMLProcInst',
        label: 'Remove XML processing instruction',
        description: 'Removes XML processing instructions',
        enabled: true,
    },
    {
        name: 'removeComments',
        label: 'Remove comments',
        description: 'Removes all SVG comments',
        enabled: true,
    },
    {
        name: 'removeMetadata',
        label: 'Remove metadata',
        description: 'Removes <metadata> elements',
        enabled: true,
    },
    {
        name: 'removeEditorsNSData',
        label: 'Remove editor data',
        description: 'Removes Inkscape, Illustrator, and other editor namespace data',
        enabled: true,
    },
    {
        name: 'cleanupAttrs',
        label: 'Clean attributes',
        description: 'Cleans up attribute whitespace',
        enabled: true,
    },
    {
        name: 'mergeStyles',
        label: 'Merge styles',
        description: 'Merges multiple <style> elements into one',
        enabled: true,
    },
    {
        name: 'inlineStyles',
        label: 'Inline styles',
        description: 'Moves CSS declarations from <style> to element attributes',
        enabled: true,
    },
    {
        name: 'minifyStyles',
        label: 'Minify styles',
        description: 'Minifies inline CSS with csso',
        enabled: true,
    },
    {
        name: 'cleanupIds',
        label: 'Clean IDs',
        description: 'Removes and minifies unused IDs',
        enabled: true,
    },
    {
        name: 'removeUselessDefs',
        label: 'Remove useless defs',
        description: 'Removes elements in <defs> that are not referenced',
        enabled: true,
    },
    {
        name: 'cleanupNumericValues',
        label: 'Clean numeric values',
        description: 'Rounds numeric values to reduce precision',
        enabled: true,
    },
    {
        name: 'convertColors',
        label: 'Convert colors',
        description: 'Converts color values to shorter equivalents',
        enabled: true,
    },
    {
        name: 'removeUnknownsAndDefaults',
        label: 'Remove defaults',
        description: 'Removes unknown elements and attributes, and default values',
        enabled: true,
    },
    {
        name: 'removeNonInheritableGroupAttrs',
        label: 'Remove non-inheritable group attrs',
        description: 'Removes non-inheritable group presentation attributes',
        enabled: true,
    },
    {
        name: 'removeUselessStrokeAndFill',
        label: 'Remove useless stroke/fill',
        description: 'Removes useless stroke and fill attributes',
        enabled: true,
    },
    {
        name: 'removeViewBox',
        label: 'Remove ViewBox',
        description: 'Removes viewBox attribute when possible',
        enabled: false,
    },
    {
        name: 'cleanupEnableBackground',
        label: 'Clean enable-background',
        description: 'Removes or cleans up the enable-background attribute',
        enabled: true,
    },
    {
        name: 'removeHiddenElems',
        label: 'Remove hidden elements',
        description: 'Removes hidden or invisible elements',
        enabled: true,
    },
    {
        name: 'removeEmptyText',
        label: 'Remove empty text',
        description: 'Removes empty text elements',
        enabled: true,
    },
    {
        name: 'convertShapeToPath',
        label: 'Convert shapes to path',
        description: 'Converts basic shapes (rect, circle, etc.) to paths',
        enabled: false,
    },
    {
        name: 'convertEllipseToCircle',
        label: 'Convert ellipse to circle',
        description: 'Converts ellipses to circles where possible',
        enabled: true,
    },
    {
        name: 'moveElemsAttrsToGroup',
        label: 'Move attrs to group',
        description: 'Moves common attributes to group elements',
        enabled: true,
    },
    {
        name: 'moveGroupAttrsToElems',
        label: 'Move group attrs to elements',
        description: 'Moves some group attributes to element children',
        enabled: true,
    },
    {
        name: 'collapseGroups',
        label: 'Collapse groups',
        description: 'Collapses useless groups',
        enabled: true,
    },
    {
        name: 'convertPathData',
        label: 'Convert path data',
        description: 'Optimizes path data: converting absolute to relative coords, removing redundant commands, etc.',
        enabled: true,
    },
    {
        name: 'convertTransform',
        label: 'Convert transforms',
        description: 'Collapses multiple transforms into one and converts matrices to short equivalents',
        enabled: true,
    },
    {
        name: 'removeEmptyAttrs',
        label: 'Remove empty attributes',
        description: 'Removes empty attributes',
        enabled: true,
    },
    {
        name: 'removeEmptyContainers',
        label: 'Remove empty containers',
        description: 'Removes empty container elements',
        enabled: true,
    },
    {
        name: 'mergePaths',
        label: 'Merge paths',
        description: 'Merges multiple paths into one if possible',
        enabled: true,
    },
    {
        name: 'removeUnusedNS',
        label: 'Remove unused namespaces',
        description: 'Removes unused namespace declarations',
        enabled: true,
    },
    {
        name: 'sortDefsChildren',
        label: 'Sort defs children',
        description: 'Sorts children of <defs> for better gzip compression',
        enabled: true,
    },
    {
        name: 'removeTitle',
        label: 'Remove title',
        description: 'Removes <title> elements (may affect accessibility)',
        enabled: false,
    },
    {
        name: 'removeDesc',
        label: 'Remove description',
        description: 'Removes <desc> elements',
        enabled: true,
    },
];

export const SAMPLE_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Inkscape SVG Export -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
  width="200px" height="200px" viewBox="0 0 200 200">
  <metadata>
    <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
      <rdf:Description rdf:about=""/>
    </rdf:RDF>
  </metadata>
  <defs>
    <style type="text/css">
      .st0 {
        fill: #FF6B6B;
      }
      .st1 {
        fill: #4ECDC4;
        stroke: #000000;
        stroke-width: 2px;
      }
    </style>
  </defs>
  <rect x="0" y="0" width="200" height="200" fill="#FFFFFF" opacity="1.0"/>
  <g id="layer1" transform="translate(0, 0) scale(1, 1)">
    <circle class="st0" cx="100.0" cy="100.0" r="80.000" />
    <rect class="st1" x="60.0" y="60.0" width="80.000" height="80.000" rx="10.0" ry="10.0"/>
    <path d="M 100.0,30.0 L 170.0,150.0 L 30.0,150.0 Z" fill="#45B7D1" stroke="none"/>
  </g>
</svg>`;
