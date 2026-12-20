# syntax=docker/dockerfile:1

FROM node:26.15-alpine3.25 AS builder

WORKDIR /app

# install python and build tools for node-gyp
RUN apk add --no-cache python3 make g++

# install all modules
COPY ./package.json ./package-lock.json /app/
RUN npm ci

# download flowR's signature database (before we copy the sources, so changing them does not download it again)
RUN npm run sigdb:download -- /app/sigdb

# copy the source and build files of all modules into the workdir and build them
COPY ./src /app/src
COPY ./tsconfig.json /app/
RUN npm run build

FROM node:26.15-alpine3.25 AS analyzer-sample

LABEL author="Florian Sihler" git="https://github.com/flowr-analysis/sample-analyzer-project-query"

WORKDIR /app

# the signature database, flowR searches for it in this directory
COPY --from=builder /app/sigdb /app/sigdb
ENV FLOWR_SIGDB_DIR=/app/sigdb

# copy the package.jsons and the built sample
COPY ./package.json ./package-lock.json /app/
COPY --from=builder /app/dist /app

# make new user and clean up the test files
RUN rm -rf /app/**/tsconfig.tsbuildinfo /app/**/*.d.ts /app/test/* && addgroup -S flowr && adduser -S flowr -G flowr
USER flowr

# we also configure basic memory options
ENTRYPOINT [\
   "node",\
   "--max-old-space-size=8192",\
   "--stack-size=8192",\
   "--max-semi-space-size=64",\
   "/app/main.min.js"\
  ]
