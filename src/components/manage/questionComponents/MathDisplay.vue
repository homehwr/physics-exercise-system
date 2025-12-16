<template>
  <span class="math-display" v-html="renderedFormula"></span>
</template>

<script>
import katex from 'katex';
import 'katex/dist/katex.min.css';

export default {
  name: 'MathDisplay',
  props: {
    latex: String
  },
  computed: {
    renderedFormula() {
      if (!this.latex) return '';
      
      try {
        return katex.renderToString(this.latex, {
          throwOnError: false,
          displayMode: false
        });
      } catch (e) {
        console.error('KaTeX rendering error:', e);
        return this.latex;
      }
    }
  }
};
</script>

<style scoped>
.math-display {
  display: inline-block;
  vertical-align: middle;
  margin: 0 2px;
}
</style>