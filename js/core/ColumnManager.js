/* =========================================
   COLUMN MANAGER - PERSONALIZACIÓN DE COLUMNAS
   ========================================= */
window.ColumnManager = {
    STORAGE_KEY: 'inventario_column_config_v2',
    config: {
        codigoFel: true,
        codigo: true,
        descripcion: true,
        descFactura: true,
        costoSinIva: true,
        costo: true,
        precioSinIva: true,
        precio: true,
        stockReal: true,
        ventas: true,
        proveedores: true,
        stockInicial: true,
        acciones: true
    },

    init() {
        const saved = localStorage.getItem(this.STORAGE_KEY);
        if (saved) {
            try {
                this.config = { ...this.config, ...JSON.parse(saved) };
            } catch (e) {
                console.error("Error al cargar configuración de columnas:", e);
            }
        }

        this.syncCheckboxes();

        document.querySelectorAll('#modalColumnas input[data-col-target]').forEach(chk => {
            chk.addEventListener('change', (e) => {
                const colKey = e.target.dataset.colTarget;
                this.config[colKey] = e.target.checked;
                this.saveAndApply();
            });
        });

        this.apply();
    },

    syncCheckboxes() {
        document.querySelectorAll('#modalColumnas input[data-col-target]').forEach(chk => {
            const colKey = chk.dataset.colTarget;
            if (this.config[colKey] !== undefined) {
                chk.checked = !!this.config[colKey];
            }
        });
    },

    saveAndApply() {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.config));
        this.apply();
    },

    resetDefaults() {
        Object.keys(this.config).forEach(k => this.config[k] = true);
        this.syncCheckboxes();
        this.saveAndApply();
    },

    apply() {
        let styleEl = document.getElementById('column-manager-styles');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'column-manager-styles';
            document.head.appendChild(styleEl);
        }

        let css = '';
        Object.keys(this.config).forEach(colKey => {
            const isVisible = this.config[colKey];
            if (!isVisible) {
                css += `[data-col="${colKey}"] { display: none !important; }\n`;
            }
        });

        styleEl.textContent = css;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.ColumnManager.init();
});
