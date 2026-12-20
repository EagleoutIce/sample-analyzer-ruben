# Query an R project with flowR

This sample uses [flowR](https://github.com/flowr-analysis/flowr) to find the function calls in an R project that import, transform, model, or plot data, and writes them to a CSV file.

## Usage

```bash
git clone https://github.com/EagleoutIce/sample-analyzer-ruben.git
cd sample-analyzer-ruben
npm install
npm run sigdb:download   # optional (~70 MB), helps flowR to find the package of a function
npm run main -- sample-project output.csv
```

Or with docker (the image includes the signature database):

```bash
docker build -t sample-analyzer .
docker run --rm -u "$(id -u):$(id -g)" -v "$PWD":"/data" sample-analyzer /data/sample-project /data/output.csv
```

## Output

Each row is one call:

| Column                                             | Description                                                               |
|----------------------------------------------------|---------------------------------------------------------------------------|
| `id`                                               | flowR's id of the call                                                    |
| `name`                                             | Function name, with its package if known (`utils::read.csv`)              |
| `kind`                                             | What the call does (`import`, `visualize`, ...)                           |
| `subkind`                                          | flowR's semantic tags, separated by `;` (`reads`, `draws-points`, ...)    |
| `file`                                             | File, relative to the project                                             |
| `lineStart`, `columnStart`, `lineEnd`, `columnEnd` | Position, starting at 1, end included                                     |
| `linkedIds`                                        | Related calls, separated by `;` (`points` links to its `plot`)            |
| `backwardSlice`                                    | Ids of everything the call depends on, separated by `;`                   |

## Changing the Query

- [`src/function-taggings.json`](src/function-taggings.json): which function has which `kind`
- [`src/query.ts`](src/query.ts): the full query, i.e., the taggings and everything flowR knows by itself
- [`src/csv.ts`](src/csv.ts): the CSV output

See the [flowR wiki](https://github.com/flowr-analysis/flowr/wiki/Query-API) for all available queries.
