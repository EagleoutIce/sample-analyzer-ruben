import { Identifier } from '@eagleoutice/flowr/dataflow/environments/identifier';
import { callFnProps } from '@eagleoutice/flowr/dataflow/environments/query-fn-props';
import { Dataflow } from '@eagleoutice/flowr/dataflow/graph/df-helper';
import type { FlowrAnalyzer } from '@eagleoutice/flowr/project/flowr-analyzer';
import { DefaultDependencyCategoryNames } from '@eagleoutice/flowr/queries/catalog/dependencies-query/dependencies-query-format';
import type { Queries, SupportedQueryTypes } from '@eagleoutice/flowr/queries/query';
import { NodeId } from '@eagleoutice/flowr/r-bridge/lang-4.x/ast/model/processing/node-id';
import { staticSlice } from '@eagleoutice/flowr/slicing/static/static-slicer';
import { SourceLocation } from '@eagleoutice/flowr/util/range';
import path from 'path';

const Header = ['id', 'name', 'kind', 'subkind', 'file', 'lineStart', 'columnStart', 'lineEnd', 'columnEnd', 'linkedIds', 'backwardSlice'];

// flowR's categories that the taggings name differently
const KindOfCategory: Record<string, string> = { read: 'import', statistics: 'model' };

// how often the slicer may revisit a node, flowR's default of 50 is a lot slower for big projects
const SliceThreshold = 5;

function toCsvLine(cells: readonly (string | number)[]): string {
   return cells.map(c => typeof c === 'string' ? `"${c.replaceAll('"', '""')}"` : c).join(',') + '\n';
}

/** Yields the CSV line by line, so that we never hold all slices in memory */
export async function* queryToCsv(analyzer: FlowrAnalyzer, folder: string, queries: Queries<SupportedQueryTypes>): AsyncGenerator<string> {
   const { 'call-context': { kinds }, dependencies } = await analyzer.query(queries);
   const ast = await analyzer.normalize();
   const info = await analyzer.dataflow();
   const ctx = analyzer.inspectContext();

   const tagged = Object.entries(kinds).flatMap(([kind, { subkinds }]) =>
      Object.values(subkinds).flat().map(({ id, name }) => ({ id, name, kind })));
   // flowR also reports calls that are not part of the source code (e.g., of anonymous functions), we skip them
   const known = DefaultDependencyCategoryNames.flatMap(category =>
      dependencies[category].flatMap(({ nodeId: id, functionName: name, linkedIds }) =>
         id === undefined || !ast.idMap.has(id) ? [] : [{ id, name, kind: KindOfCategory[category] ?? category, linkedIds }]));

   const taggedIds = new Set(tagged.map(t => t.id));
   const links = new Map(known.filter(k => k.linkedIds).map(k => [k.id, k.linkedIds]));
   const calls = new Map([...tagged, ...known.filter(k => !taggedIds.has(k.id))]
      .sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }))
      .map(c => [`${c.id} ${c.kind}`, c]));

   yield toCsvLine(Header);
   for(const { id, name, kind } of calls.values()) {
      const [lineStart, columnStart, lineEnd, columnEnd, file] = SourceLocation.fromNode(ast.idMap.get(id)) ?? ['', '', '', '', ''];
      const qualified = Dataflow.qualify(id, info.graph);
      const slice = staticSlice({ ctx, info, ast, ids: [id], threshold: SliceThreshold }).result;
      yield toCsvLine([
         id,
         qualified ? Identifier.toString(qualified) : Identifier.getName(name),
         kind,
         callFnProps(id, info)?.tags?.join(';') ?? '',
         file ? path.relative(folder, file) : '',
         lineStart, columnStart, lineEnd, columnEnd,
         links.get(id)?.join(';') ?? '',
         [...slice].filter(s => !NodeId.isBuiltIn(s)).join(';')
      ]);
   }
}
