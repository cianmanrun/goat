import {build} from 'esbuild'
await build({entryPoints:['client/wallet.mjs'],format:'esm',bundle:true,platform:'browser',target:'es2022',minify:true,legalComments:'eof',outfile:process.argv[2]})
