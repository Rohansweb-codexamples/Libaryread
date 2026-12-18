import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  base: "/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), "index.html"),
        books: resolve(process.cwd(), "pages/books.html"),
        reading: resolve(process.cwd(), "pages/reading.html"),
        finished: resolve(process.cwd(), "pages/finished.html"),
        discover: resolve(process.cwd(), "pages/discover.html")
      }
    }
  }
});
