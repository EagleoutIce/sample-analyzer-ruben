import { FlowrAnalyzerBuilder } from '@eagleoutice/flowr/project/flowr-analyzer-builder';
import { fileProtocol } from '@eagleoutice/flowr/r-bridge/retriever.js';
import { log, LogLevel } from '@eagleoutice/flowr/util/log';
import fs from 'fs';
import { pipeline } from 'stream/promises';
import { queryToCsv } from './csv';
import { query } from './query';

async function main(folder: string, outputFile: string) {
   log.updateSettings(s => {
      s.settings.minLevel = LogLevel.Fatal;
   });

   const analyzer = await new FlowrAnalyzerBuilder()
      .setEngine('tree-sitter')
      .build();
   analyzer.addRequest(fileProtocol + folder);
   try {
      const time = Date.now();
      // run the query and stream the resulting csv lines to the output file
      const csvLines = queryToCsv(analyzer, folder, query);
      const csvFile = fs.createWriteStream(outputFile);
      await pipeline(csvLines, csvFile);

      const files = analyzer.inspectContext().files.loadingOrder.getLoadingOrder().length;
      console.log(`Analyzed ${files} file(s) in ${((Date.now() - time) / 1000).toFixed(1)}s, see ${outputFile}`);
   } finally {
      analyzer.close();
   }
}

const [folder, outputFile] = process.argv.slice(2);
if(!folder || !outputFile) {
   console.error('Usage: ts-node src/main.ts <folder> <output.csv>');
   process.exit(1);
}

void main(folder, outputFile).catch(err => {
   console.error('Error during analysis:', err);
   process.exit(1);
});
