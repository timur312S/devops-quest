import { defineConfig } from 'vite';
export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'questions', test: /src\/content\.json$/ },
            { name: 'foundations', test: /foundations\.json$/ },
            { name: 'course', test: /course\.json$/ },
            { name: 'vocabulary', test: /vocabulary\.json$/ },
            { name: 'react', test: /node_modules\/(react|react-dom|scheduler)\// },
          ],
        },
      },
    },
  },
});
