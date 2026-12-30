// Custom VitePress theme: wraps DefaultTheme with Layout.vue (reading progress bar, sidebar
// platform switcher, doc metadata header) and registers NacreHome for the home page.
import DefaultTheme from 'vitepress/theme';
import Layout from './Layout.vue';
import NacreHome from './home/NacreHome.vue';
import './custom.css';

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('NacreHome', NacreHome);
  },
};
