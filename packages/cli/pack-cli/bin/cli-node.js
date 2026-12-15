#!/usr/bin/env -S node

/* eslint-disable header/header */

import { cli } from "../build/esm/index.js";
cli(process.argv).catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
