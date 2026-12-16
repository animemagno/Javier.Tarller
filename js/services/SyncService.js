// SyncService.js (Depurado para Taller Javier)
// Inventario y Ventas comparten la misma base de datos (tallerjavier-d5790),
// por lo que no se requiere sincronización entre bases externas.
class SyncService {
    constructor() {
        this.dbOrigen = firebase.firestore();
        this.dbDestino = this.dbOrigen;
    }

    async analizarDiferencias() {
        console.info("SyncService: Inventario y Ventas ya comparten la misma base de datos.");
        return [];
    }

    async ejecutarSincronizacion() {
        console.info("SyncService: Sincronización externa deshabilitada porque Inventario y Ventas usan la misma base de datos.");
        return 0;
    }
}
