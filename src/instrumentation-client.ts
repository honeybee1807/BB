// Runs once in the browser before the site's own code starts.

import { config } from "zod/v4/core";

// Zod probes for JIT support with Function(""), which the production CSP reports as a blocked eval.
config({ jitless: true });
