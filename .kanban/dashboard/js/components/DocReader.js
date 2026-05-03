// dashboard/js/components/DocReader.js
import { ref, onMounted } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';
import { api } from '../utils/api.js';

/**
 * Build a file tree from a flat list of docs.
 * Each doc has a `path` field (e.g., "guide/intro.md") and a `name` field.
 * Returns an array of tree nodes:
 *   { type: 'dir', name, path, children: [...], collapsed: false }
 *   { type: 'file', name, path }
 */
function buildFileTree(docs) {
  const root = { children: [] };

  docs.forEach(doc => {
    const parts = doc.path.split('/');
    let current = root;

    // Walk through directory parts (all but the last segment)
    for (let i = 0; i < parts.length - 1; i++) {
      const dirName = parts[i];
      const dirPath = parts.slice(0, i + 1).join('/');

      let dirNode = current.children.find(c => c.type === 'dir' && c.name === dirName);
      if (!dirNode) {
        dirNode = { type: 'dir', name: dirName, path: dirPath, children: [], collapsed: false };
        current.children.push(dirNode);
      }
      current = dirNode;
    }

    // Add the file node
    current.children.push({
      type: 'file',
      name: doc.name || parts[parts.length - 1],
      path: doc.path
    });
  });

  // Sort: directories first, then files, alphabetically within each group
  const sortChildren = (nodes) => {
    nodes.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    nodes.forEach(n => {
      if (n.type === 'dir' && n.children) {
        sortChildren(n.children);
      }
    });
  };

  sortChildren(root.children);
  return root.children;
}

export const DocReader = {
  setup() {
    const docs = ref([]);
    const fileTree = ref([]);
    const selectedDoc = ref(null);
    const docContent = ref('');
    const loading = ref(true);
    const docLoading = ref(false);
    const collapsedDirs = ref({});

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

    const toggleDir = (dirPath) => {
      collapsedDirs.value[dirPath] = !collapsedDirs.value[dirPath];
    };

    const isDirCollapsed = (dirPath) => {
      // Default: first-level dirs are expanded (not collapsed)
      // Deeper dirs default to collapsed
      return !!collapsedDirs.value[dirPath];
    };

    onMounted(async () => {
      try {
        docs.value = await api.getDocs();
        fileTree.value = buildFileTree(docs.value);

        // Default: expand first-level directories
        fileTree.value.forEach(node => {
          if (node.type === 'dir') {
            collapsedDirs.value[node.path] = false;
          }
        });

        if (docs.value.length > 0) {
          await loadDoc(docs.value[0]);
        }
      } catch (e) {
        console.error('Failed to load docs list', e);
      } finally {
        loading.value = false;
      }
    });

    return {
      docs, fileTree, selectedDoc, docContent, loading, docLoading,
      loadDoc, toggleDir, isDirCollapsed
    };
  },
  template: `
    <div v-if="loading" class="loading">Loading docs...</div>
    <div v-else class="docs-layout">
      <div class="docs-sidebar">
        <h4>Documents</h4>
        <template v-for="node in fileTree" :key="node.path">
          <!-- Directory node -->
          <div v-if="node.type === 'dir'" class="tree-dir">
            <div class="tree-dir-header" @click="toggleDir(node.path)">
              <span class="tree-dir-icon" :class="{ collapsed: isDirCollapsed(node.path) }">\u{25BC}</span>
              <span class="tree-folder-icon">\u{1F4C1}</span>
              <span>{{ node.name }}</span>
            </div>
            <div class="tree-dir-children" :class="{ collapsed: isDirCollapsed(node.path) }">
              <template v-for="child in node.children" :key="child.path">
                <div v-if="child.type === 'dir'" class="tree-dir">
                  <div class="tree-dir-header" @click="toggleDir(child.path)">
                    <span class="tree-dir-icon" :class="{ collapsed: isDirCollapsed(child.path) }">\u{25BC}</span>
                    <span class="tree-folder-icon">\u{1F4C1}</span>
                    <span>{{ child.name }}</span>
                  </div>
                  <div class="tree-dir-children" :class="{ collapsed: isDirCollapsed(child.path) }">
                    <div v-for="grandChild in child.children" :key="grandChild.path"
                         class="tree-file-item"
                         :class="{ active: selectedDoc === grandChild.path }"
                         @click="loadDoc(grandChild)">
                      <span class="tree-file-icon">\u{1F4C4}</span>
                      <span>{{ grandChild.name }}</span>
                    </div>
                  </div>
                </div>
                <div v-else
                     class="tree-file-item"
                     :class="{ active: selectedDoc === child.path }"
                     @click="loadDoc(child)">
                  <span class="tree-file-icon">\u{1F4C4}</span>
                  <span>{{ child.name }}</span>
                </div>
              </template>
            </div>
          </div>
          <!-- File node at root level -->
          <div v-else
               class="tree-file-item"
               :class="{ active: selectedDoc === node.path }"
               @click="loadDoc(node)">
            <span class="tree-file-icon">\u{1F4C4}</span>
            <span>{{ node.name }}</span>
          </div>
        </template>
        <div v-if="docs.length === 0" class="empty-state">No documents</div>
      </div>
      <div class="docs-content">
        <div v-if="docLoading" class="loading">Loading...</div>
        <div v-else class="markdown-body" v-html="docContent"></div>
      </div>
    </div>
  `
};
