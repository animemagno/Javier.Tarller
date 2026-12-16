// Clase UI Global (Sin Import/Export)
class InventoryUI {
    constructor() {
        this.els = {
            tableBody: document.getElementById('inventario-body'),
            searchInput: document.getElementById('buscar-producto'),
            modalEdit: document.getElementById('modalEditarProducto'),
            formEdit: document.getElementById('form-editar-producto'),
            formNew: document.getElementById('form-nuevo-producto'),

            // Excel
            dropArea: document.getElementById('excel-drop-area'),
            fileInput: document.getElementById('excel-file'),
            excelPreview: document.getElementById('excel-preview'),
            excelContent: document.getElementById('excel-preview-content')
        };
    }

    // Formatea precios sin IVA con 5 a 6 decimales según precisión requerida
    formatSinIva(val) {
        const num = parseFloat(val) || 0;
        const fixed6 = num.toFixed(6);
        return fixed6.endsWith('0') ? fixed6.slice(0, -1) : fixed6;
    }

    renderTable(products, activeProviders = [], monthInfo = {}) {
        // Actualizar cabeceras dinámicas siempre (incluso si la tabla está vacía)
        const thead = document.getElementById('inventario-thead');
        if (thead) {
            const tr = thead.querySelector('tr');
            if (tr) {
                // Limpiar columnas de proveedores anteriores
                tr.querySelectorAll('.dinamico-prov').forEach(e => e.remove());

                const thStockFin = document.getElementById('th-dinamico-stock-real');
                if (thStockFin) {
                    thStockFin.innerHTML = monthInfo.endDateShort
                        ? `STOCK (FIN DE MES)<br><small style="font-weight:600; opacity:0.85;">${monthInfo.endDateShort}</small>`
                        : `STOCK (FIN DE MES)`;
                }

                const thVentas = document.getElementById('th-dinamico-ventas');
                if (thVentas) {
                    thVentas.innerHTML = monthInfo.monthNameUpper
                        ? `VENTAS DEL MES<br><small style="font-weight:600; opacity:0.85;">${monthInfo.monthNameUpper}</small>`
                        : `VENTAS DEL MES`;
                }

                const thStockIni = document.getElementById('th-dinamico-stock-inicial');
                if (thStockIni) {
                    thStockIni.innerHTML = monthInfo.prevEndDateShort
                        ? `STOCK INICIO DE MES<br><small style="font-weight:600; opacity:0.85;">${monthInfo.prevEndDateShort}</small>`
                        : `STOCK INICIO DE MES`;
                }

                // Insertar columnas de proveedores después de Ventas del Mes (antes de Stock Inicio de Mes)
                const refNode = document.getElementById('th-dinamico-stock-inicial');
                activeProviders.forEach(prov => {
                    const th = document.createElement('th');
                    th.className = 'dinamico-prov';
                    th.dataset.col = 'proveedores';
                    th.style.color = '#2980b9';
                    th.innerText = prov;
                    tr.insertBefore(th, refNode);
                });
            }
        }

        const totalCols = 12 + (activeProviders ? activeProviders.length : 0);

        if (!products || products.length === 0) {
            this.els.tableBody.innerHTML = `
                <tr>
                    <td colspan="${totalCols}" style="text-align:center; padding:30px; color:#888;">
                        <i class="fas fa-box-open" style="font-size:2rem;margin-bottom:10px;"></i><br>
                        No se encontraron productos para este período
                    </td>
                </tr>
            `;
            if (window.ColumnManager) window.ColumnManager.apply();
            return;
        }

        this.els.tableBody.innerHTML = products.map(p => {
            const stockClass = p.stockReal <= (p.stockMinimo || 0) && p.stockReal > 0 ? 'stock-bajo' :
                p.stockReal <= 0 ? 'stock-critico' : 'stock-normal';

            const costoConIvaFmt = "$" + (parseFloat(p.precioCosto) || 0).toFixed(2);
            const costoSinIvaFmt = "$" + this.formatSinIva(p.costoSinIva);
            const precioConIvaFmt = "$" + (parseFloat(p.precioVenta) || 0).toFixed(2);
            const precioSinIvaFmt = "$" + this.formatSinIva(p.precioSinIva);

            // Generar celdas de proveedores en el orden de la primera factura del mes
            const tdProveedores = activeProviders.map(prov => {
                const cant = p.providers && p.providers[prov] ? p.providers[prov] : 0;
                return `<td data-col="proveedores" style="text-align:center; color:#2980b9; font-weight:bold;">${cant > 0 ? cant : ''}</td>`;
            }).join('');

            return `
                <tr data-id="${p.id}">
                    <td data-col="codigoFel" style="color:#475569;">${p.codigoFel || ''}</td>
                    <td data-col="codigo"><strong>${p.codigo || ''}</strong></td>
                    <td data-col="descripcion">${p.descInventario || ''}</td>
                    <td data-col="descFactura"><small style="color:#475569;">${p.descFactura || ''}</small></td>
                    <td data-col="costoSinIva" style="text-align:right; color:#64748b; font-family:monospace;">${costoSinIvaFmt}</td>
                    <td data-col="costo" style="text-align:right; font-family:monospace;">${costoConIvaFmt}</td>
                    <td data-col="precioSinIva" style="text-align:right; color:#64748b; font-family:monospace;">${precioSinIvaFmt}</td>
                    <td data-col="precio" class="precio" style="font-weight:bold; color:#2c3e50; text-align:right; font-family:monospace;">${precioConIvaFmt}</td>
                    <td data-col="stockReal" class="${stockClass}" style="text-align:center; font-size:1.05em; background:#ecfdf5;">${p.stockReal}</td>
                    <td data-col="ventas" style="text-align:center; color:#c0392b; font-weight:bold; background:#fef2f2;">${p.totalVentas > 0 ? p.totalVentas : ''}</td>
                    ${tdProveedores}
                    <td data-col="stockInicial" style="text-align:center; background:#f8fafc; font-weight:600;" title="Stock al inicio del mes">${p.stockInicial}</td>
                    <td data-col="acciones" style="text-align:center; white-space:nowrap;">
                        <button class="icon-btn btn-edit" title="Editar" onclick="window.editarProducto('${p.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="icon-btn btn-delete" title="Eliminar" onclick="window.eliminarProducto('${p.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        if (window.ColumnManager) window.ColumnManager.apply();
    }

    showEditModal(product) {
        // Llenar campos
        document.getElementById('edit-id').value = product.id;
        const elFel = document.getElementById('edit-codigo-fel');
        if (elFel) elFel.value = product.codigoFel || "";
        document.getElementById('edit-codigo').value = product.codigo || "";
        document.getElementById('edit-codigos-proveedor').value = Array.isArray(product.codigosProveedor) ? product.codigosProveedor.join(', ') : '';
        document.getElementById('edit-desc-inventario').value = product.descInventario || "";
        document.getElementById('edit-desc-factura').value = product.descFactura || "";

        const costoConIva = parseFloat(product.precioCosto) || 0;
        const costoSinIva = product.costoSinIva !== undefined ? parseFloat(product.costoSinIva) : (costoConIva / 1.13);
        const ventaConIva = parseFloat(product.precioVenta) || 0;
        const ventaSinIva = product.precioSinIva !== undefined ? parseFloat(product.precioSinIva) : (ventaConIva / 1.13);

        const elCostoSinIva = document.getElementById('edit-costo-sin-iva');
        if (elCostoSinIva) elCostoSinIva.value = this.formatSinIva(costoSinIva);
        document.getElementById('edit-precio-costo').value = costoConIva.toFixed(2);

        const elVentaSinIva = document.getElementById('edit-precio-sin-iva');
        if (elVentaSinIva) elVentaSinIva.value = this.formatSinIva(ventaSinIva);
        document.getElementById('edit-precio-venta').value = ventaConIva.toFixed(2);

        const elStockIni = document.getElementById('edit-stock-inicial');
        if (elStockIni) elStockIni.value = product.stockInicial !== undefined ? product.stockInicial : (product.existencia || 0);

        const elVentasMes = document.getElementById('edit-ventas-mes');
        if (elVentasMes) elVentasMes.value = product.totalVentas || 0;

        document.getElementById('edit-existencia').value = product.existencia !== undefined ? product.existencia : 0;
        document.getElementById('edit-stock-minimo').value = product.stockMinimo || 5;
        document.getElementById('edit-credito-fiscal').checked = !!product.creditoFiscal;
        document.getElementById('edit-proveedor').value = product.proveedor || '';

        this.els.modalEdit.style.display = 'flex';
    }

    hideEditModal() {
        this.els.modalEdit.style.display = 'none';
        this.els.formEdit.reset();
    }

    getEditFormData() {
        const costoConIva = parseFloat(document.getElementById('edit-precio-costo')?.value) || 0;
        const rawCostoSinIva = document.getElementById('edit-costo-sin-iva')?.value;
        const costoSinIva = (rawCostoSinIva !== undefined && rawCostoSinIva !== '') ? (parseFloat(rawCostoSinIva) || 0) : (costoConIva / 1.13);

        const ventaConIva = parseFloat(document.getElementById('edit-precio-venta')?.value) || 0;
        const rawVentaSinIva = document.getElementById('edit-precio-sin-iva')?.value;
        const precioSinIva = (rawVentaSinIva !== undefined && rawVentaSinIva !== '') ? (parseFloat(rawVentaSinIva) || 0) : (ventaConIva / 1.13);

        const elStockIni = document.getElementById('edit-stock-inicial');
        const elVentasMes = document.getElementById('edit-ventas-mes');

        return {
            id: document.getElementById('edit-id').value,
            codigoFel: (document.getElementById('edit-codigo-fel')?.value || '').trim(),
            codigo: (document.getElementById('edit-codigo').value || '').trim(),
            codigosProveedor: document.getElementById('edit-codigos-proveedor').value,
            descInventario: (document.getElementById('edit-desc-inventario').value || '').trim(),
            descFactura: (document.getElementById('edit-desc-factura').value || '').trim(),
            costoSinIva: costoSinIva,
            precioCosto: costoConIva,
            precioSinIva: precioSinIva,
            precioVenta: ventaConIva,
            stockInicial: elStockIni && elStockIni.value !== '' ? parseFloat(elStockIni.value) : undefined,
            ventasMes: elVentasMes && elVentasMes.value !== '' ? parseFloat(elVentasMes.value) : undefined,
            existencia: parseFloat(document.getElementById('edit-existencia').value) || 0,
            stockMinimo: parseFloat(document.getElementById('edit-stock-minimo').value) || 0,
            creditoFiscal: document.getElementById('edit-credito-fiscal').checked,
            proveedor: document.getElementById('edit-proveedor').value
        };
    }

    getNewFormData() {
        const costoConIva = parseFloat(document.getElementById('precio-costo')?.value) || 0;
        const rawCostoSinIva = document.getElementById('costo-sin-iva')?.value;
        const costoSinIva = (rawCostoSinIva !== undefined && rawCostoSinIva !== '') ? (parseFloat(rawCostoSinIva) || 0) : (costoConIva / 1.13);

        const ventaConIva = parseFloat(document.getElementById('precio-venta')?.value) || 0;
        const rawVentaSinIva = document.getElementById('precio-sin-iva')?.value;
        const precioSinIva = (rawVentaSinIva !== undefined && rawVentaSinIva !== '') ? (parseFloat(rawVentaSinIva) || 0) : (ventaConIva / 1.13);

        return {
            codigoFel: (document.getElementById('codigo-fel')?.value || '').trim(),
            codigo: (document.getElementById('codigo').value || '').trim(),
            codigosProveedor: document.getElementById('codigos-proveedor').value,
            descInventario: (document.getElementById('desc-inventario').value || '').trim(),
            descFactura: (document.getElementById('desc-factura').value || '').trim(),
            costoSinIva: costoSinIva,
            precioCosto: costoConIva,
            precioSinIva: precioSinIva,
            precioVenta: ventaConIva,
            existencia: parseFloat(document.getElementById('existencia').value) || 0,
            stockMinimo: parseFloat(document.getElementById('stock-minimo').value) || 0,
            creditoFiscal: document.getElementById('credito-fiscal').checked,
            proveedor: document.getElementById('proveedor').value,
            categoria: document.getElementById('categoria').value
        };
    }

    clearNewForm() {
        this.els.formNew.reset();
    }

    // Tabs logic
    activateTab(tabId) {
        // Update Buttons
        document.querySelectorAll('.tab-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.target === tabId);
        });

        // Update Content
        document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
        const content = document.getElementById(`tab-${tabId}`);
        if (content) content.classList.add('active');
    }

    renderExcelPreview(data) {
        this.els.excelPreview.style.display = 'block';
        this.els.dropArea.style.display = 'none'; // ocultar drop area

        let html = '<table class="inventario-table"><thead><tr>';
        if (data.length > 0) {
            Object.keys(data[0]).forEach(key => html += `<th>${key}</th>`);
            html += '</tr></thead><tbody>';

            data.slice(0, 10).forEach(row => {
                html += '<tr>';
                Object.values(row).forEach(val => html += `<td>${val}</td>`);
                html += '</tr>';
            });
            html += '</tbody></table>';

            if (data.length > 10) {
                html += `<p style="padding:10px;text-align:center;color:#666">... y ${data.length - 10} más.</p>`;
            }
        } else {
            html = '<p>Archivo vacío o formato no reconocido</p>';
        }
        this.els.excelContent.innerHTML = html;
    }

    updateProviderSuggestions(list) {
        const dl = document.getElementById('provider-list');
        if (!dl) return;
        dl.innerHTML = '';
        list.forEach(name => {
            if (!name) return;
            const opt = document.createElement('option');
            opt.value = name;
            dl.appendChild(opt);
        });
    }
}

// Exponer globalmente
window.InventoryUI = InventoryUI;
