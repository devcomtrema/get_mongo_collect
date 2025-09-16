document.addEventListener('DOMContentLoaded', () => {
    // Elementos da UI
    const dbNavigation = document.getElementById('db-navigation');
    const contentHeader = document.getElementById('content-header');
    const contentTitle = document.getElementById('content-title');
    const backupBtn = document.getElementById('backup-btn');
    const statusMessage = document.getElementById('status-message');
    const dataViewerContainer = document.getElementById('data-viewer-container');
    const dataViewer = document.getElementById('data-viewer');
    const welcomePlaceholder = document.getElementById('welcome-placeholder');

    let currentDbName = null;
    let activeDbElement = null;

    // --- Funções Auxiliares ---

    const showStatus = (message, isError = false) => {
        const color = isError ? 'red' : 'indigo';
        statusMessage.innerHTML = `
            <div class="p-4 rounded-lg bg-${color}-100 text-${color}-800 border border-${color}-200 shadow-sm">
                ${message}
            </div>`;
        setTimeout(() => {
            statusMessage.innerHTML = '';
        }, 6000);
    };

    const toggleAccordion = (dbElement) => {
        // Fecha o accordion que estava aberto, se for diferente do clicado
        if (activeDbElement && activeDbElement !== dbElement) {
            activeDbElement.classList.remove('bg-gray-700');
            activeDbElement.nextElementSibling.classList.remove('open');
        }

        // Alterna o estado do accordion clicado
        dbElement.classList.toggle('bg-gray-700');
        const collectionsPanel = dbElement.nextElementSibling;
        collectionsPanel.classList.toggle('open');
        
        // Atualiza o elemento ativo
        activeDbElement = dbElement.classList.contains('bg-gray-700') ? dbElement : null;
    };


    // --- Renderização da UI ---

    const renderCollections = async (dbName, collectionsPanel) => {
        try {
            const response = await fetch(`/api/databases/${dbName}/collections`);
            const collections = await response.json();
            
            if (collections.length === 0) {
                collectionsPanel.innerHTML = `<p class="text-gray-400 pl-8 py-2">No collections found.</p>`;
                return;
            }

            const ul = document.createElement('ul');
            ul.className = 'pl-6 border-l-2 border-gray-600';
            collections.forEach(c => {
                const li = document.createElement('li');
                li.innerHTML = `
                    <a href="#" data-dbname="${dbName}" data-collname="${c.name}" class="flex items-center py-2 px-2 rounded hover:bg-gray-600 transition-colors duration-200">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path></svg>
                        ${c.name}
                    </a>`;
                ul.appendChild(li);
            });
            collectionsPanel.innerHTML = ''; // Limpa o "loading"
            collectionsPanel.appendChild(ul);

        } catch (error) {
            collectionsPanel.innerHTML = `<p class="text-red-400 pl-8 py-2">Error loading collections.</p>`;
        }
    };
    
    const fetchDatabases = async () => {
        try {
            const response = await fetch('/api/databases');
            const dbs = await response.json();
            dbNavigation.innerHTML = ''; // Limpa o "loading"

            dbs.filter(db => !['admin', 'local', 'config'].includes(db.name)).forEach(db => {
                const dbElement = document.createElement('div');
                dbElement.className = 'db-item p-3 rounded-md cursor-pointer hover:bg-gray-700 transition-colors duration-200 flex justify-between items-center';
                dbElement.innerHTML = `
                    <span class="font-semibold">${db.name}</span>
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
                `;
                
                const collectionsPanel = document.createElement('div');
                collectionsPanel.className = 'collections-panel';
                collectionsPanel.innerHTML = `<p class="text-gray-400 pl-8 py-2">Loading collections...</p>`;

                dbElement.addEventListener('click', () => {
                    currentDbName = db.name;
                    contentTitle.textContent = `Database: ${db.name}`;
                    contentHeader.classList.remove('hidden');
                    dataViewerContainer.classList.add('hidden');
                    welcomePlaceholder.classList.add('hidden');
                    
                    toggleAccordion(dbElement);
                    // Carrega as coleções apenas na primeira vez que abre
                    if(collectionsPanel.classList.contains('open') && collectionsPanel.childElementCount <= 1) {
                         renderCollections(db.name, collectionsPanel);
                    }
                });

                dbNavigation.appendChild(dbElement);
                dbNavigation.appendChild(collectionsPanel);
            });
        } catch (error) {
            dbNavigation.innerHTML = '<p class="text-red-400">Error fetching databases.</p>';
        }
    };

    const fetchCollectionData = async (dbName, collectionName) => {
        welcomePlaceholder.classList.add('hidden');
        dataViewer.textContent = 'Loading data...';
        dataViewerContainer.classList.remove('hidden');
        
        contentTitle.textContent = `${dbName} / ${collectionName}`;
        try {
            const response = await fetch(`/api/databases/${dbName}/collections/${collectionName}`);
            const data = await response.json();
            dataViewer.textContent = JSON.stringify(data, null, 2);
        } catch (error) {
            dataViewer.textContent = 'Error fetching data.';
            showStatus(`Error fetching data for ${collectionName}.`, true);
        }
    };

    const backupDatabase = async () => {
        if (!currentDbName) return;
        showStatus(`Starting backup for '${currentDbName}'...`);
        try {
            const response = await fetch(`/api/databases/${currentDbName}/backup`, { method: 'POST' });
            const result = await response.json();
            if (response.ok) {
                showStatus(`✅ Backup successful! Files: ${result.files.join(', ')}`);
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            showStatus(`Backup failed: ${error.message}`, true);
        }
    };

    // --- Event Listeners Globais ---
    backupBtn.addEventListener('click', backupDatabase);

    // Adiciona um event listener na navegação para capturar cliques nas coleções
    dbNavigation.addEventListener('click', (event) => {
        const link = event.target.closest('a');
        if (link && link.dataset.collname) {
            event.preventDefault();
            const { dbname, collname } = link.dataset;
            fetchCollectionData(dbname, collname);
        }
    });

    // --- Carregamento Inicial ---
    fetchDatabases();
});