import type { Queries, SupportedQueryTypes } from '@eagleoutice/flowr/queries/query';
import { DefaultDependencyCategoryNames } from '@eagleoutice/flowr/queries/catalog/dependencies-query/dependencies-query-format';
import taggings from './function-taggings.json';

export const query: Queries<SupportedQueryTypes> = [
   // the pre-analyzed function taggings (import, model, tidy, transform, visualize) and the location map
   ...taggings as Queries<SupportedQueryTypes>,
   // what flowR knows by itself: all libraries, sources, reads, writes, plots, transformations, tests, ...
   { type: 'dependencies', enabledCategories: DefaultDependencyCategoryNames }
];
