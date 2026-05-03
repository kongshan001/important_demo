// dashboard/js/components/DocReader.js
import { ref, onMounted } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from '../utils/api.js';

export const DocReader = {
  setup() {
    const docs = ref([]);
    const selectedDoc = ref(null);
    const docContent = ref('');
    const loading = ref(true);
    const docLoading = ref(false);

    const loadDoc = async (doc) => {
      selectedDoc.value = doc.path;
      docLoading.value = true;
      try {
        const result = await api.getDoc(doc.path);
        docContent.value = result.html;
      } catch (e) {
        docContent.value = '<p style="color:red;">Failed to load document</p>';
      } finally {
        docLoading.value = false;
      }
    };

    onMounted(async () => {
      try {
        docs.value = await api.getDocs();
        if (docs.value.length > 0) {
          await loadDoc(docs.value[0]);
        }
      } catch (e) {
        console.error('Failed to load docs list', e);
      } finally {
        loading.value = false;
      }
    });

    return { docs, selectedDoc, docContent, loading, docLoading, loadDoc };
  },
  template: `
    <div v-if="loading" class="loading">Loading docs...</div>
    <div v-else class="docs-layout">
      <div class="docs-sidebar">
        <h4>Documents</h4>
        <a v-for="doc in docs" :key="doc.path"
           class="doc-item" :class="{ active: selectedDoc === doc.path }"
           @click="loadDoc(doc)">
          {{ doc.name }}
        </a>
        <div v-if="docs.length === 0" class="empty-state">No documents</div>
      </div>
      <div class="docs-content">
        <div v-if="docLoading" class="loading">Loading...</div>
        <div v-else class="markdown-body" v-html="docContent"></div>
      </div>
    </div>
  `
};
