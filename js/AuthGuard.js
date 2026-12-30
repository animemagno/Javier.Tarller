// js/AuthGuard.js - Control de sesión y roles para Taller Javier
(function () {
    const ADMIN_ONLY_PAGES = [
        'inventario.html',
        'analisis_financiero.html',
        'movil_analisis.html',
        'servicios_editor.html',
        'usuarios.html'
    ];

    function getCurrentPage() {
        const path = decodeURIComponent(window.location.pathname || '');
        const file = path.split('/').pop() || 'index.html';
        return file.toLowerCase();
    }

    // Ocultar brevemente hasta verificar sesión (con respaldo de seguridad)
    document.documentElement.style.visibility = 'hidden';
    setTimeout(() => {
        if (document.documentElement.style.visibility === 'hidden') {
            document.documentElement.style.visibility = 'visible';
        }
    }, 4000);

    const AuthGuard = {
        user: null,
        profile: null,

        computeUniquePrefix(uid, nombre, usersList) {
            const normalize = (s) => String(s || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, '');

            const myName = normalize(nombre) || 'U';
            const others = (usersList || [])
                .filter(u => u.uid !== uid)
                .map(u => normalize(u.nombre || u.username || ''))
                .filter(Boolean);

            let len = 1;
            while (len < myName.length) {
                const prefix = myName.slice(0, len);
                const conflict = others.some(other => other.startsWith(prefix));
                if (!conflict) return prefix;
                len++;
            }
            return myName;
        },

        async logout() {
            try {
                await firebase.auth().signOut();
            } catch (e) {
                console.error('Error cerrando sesión:', e);
            }
            localStorage.removeItem('tallerJavierUser');
            window.location.replace('login.html');
        },

        applyRoleUI(role, nombre) {
            const page = getCurrentPage();
            document.body.classList.add('role-' + role);

            if (role !== 'admin') {
                // Ocultar elementos exclusivos de Administrador y botones de borrado
                if (!document.getElementById('role-vendedor-css')) {
                    const st = document.createElement('style');
                    st.id = 'role-vendedor-css';
                    st.textContent = `
                        [data-admin-only="true"],
                        button[onclick*="deleteSale"],
                        button[onclick*="eliminarGrupo"],
                        button[onclick*="deleteAbono"],
                        button[onclick*="eliminarVenta"],
                        .delete-sale-btn,
                        .btn-delete-sale {
                            display: none !important;
                        }
                    `;
                    document.head.appendChild(st);
                }

                document.querySelectorAll('[data-admin-only="true"]').forEach(el => {
                    el.style.display = 'none';
                });

                if (page === 'ventas.html') {
                    const hideSelectors = [
                        '.retiro-btn',
                        'button[onclick*="analisis_financiero.html"]',
                        'button[onclick*="servicios_editor.html"]'
                    ];
                    hideSelectors.forEach(sel => {
                        document.querySelectorAll(sel).forEach(el => el.style.display = 'none');
                    });
                }

                if (page === 'index.html' || page === '') {
                    document.querySelectorAll('a[href="inventario.html"], a[href="usuarios.html"]').forEach(el => {
                        el.style.display = 'none';
                    });
                }
            }

            // Si estamos en ventas_movil.html, preseleccionar el nombre del usuario
            if (page === 'ventas_movil.html') {
                const sel = document.getElementById('user-selector');
                if (sel && nombre) {
                    const exists = Array.from(sel.options).some(o => o.value === nombre);
                    if (!exists) {
                        const opt = document.createElement('option');
                        opt.value = nombre;
                        opt.textContent = nombre;
                        sel.appendChild(opt);
                    }
                    sel.value = nombre;
                    if (window.App && typeof window.App.setUsuario === 'function') {
                        window.App.setUsuario(nombre);
                    }
                }
            }

            this.renderUserBadge(nombre, role);
        },

        renderUserBadge(nombre, role) {
            if (document.getElementById('auth-user-badge')) return;

            if (!document.getElementById('auth-user-badge-css')) {
                const st = document.createElement('style');
                st.id = 'auth-user-badge-css';
                st.textContent = `
                    .auth-user-menu {
                        position: relative;
                        display: inline-flex;
                        align-items: center;
                        z-index: 9500;
                    }
                    .auth-user-menu.floating-top {
                        position: fixed;
                        top: 14px;
                        right: 18px;
                    }
                    .auth-user-trigger {
                        display: inline-flex;
                        align-items: center;
                        gap: 6px;
                        background: rgba(15, 23, 42, 0.85);
                        border: 1px solid #334155;
                        color: #f1f5f9;
                        padding: 6px 13px;
                        border-radius: 999px;
                        font-size: 0.84rem;
                        font-weight: 700;
                        cursor: pointer;
                        transition: border-color 0.2s, background 0.2s;
                        white-space: nowrap;
                    }
                    .auth-user-menu:hover .auth-user-trigger,
                    .auth-user-menu.open .auth-user-trigger {
                        border-color: #f97316;
                        background: #1e293b;
                    }
                    .auth-user-dropdown {
                        display: none;
                        position: absolute;
                        top: 100%;
                        right: 0;
                        padding-top: 6px;
                        min-width: 160px;
                    }
                    .auth-user-menu:hover .auth-user-dropdown,
                    .auth-user-menu.open .auth-user-dropdown {
                        display: block;
                    }
                    .auth-logout-option {
                        width: 100%;
                        background: #162032;
                        border: 1px solid #334155;
                        border-top: 2px solid #ef4444;
                        color: #fca5a5;
                        padding: 10px 14px;
                        border-radius: 8px;
                        font-size: 0.82rem;
                        font-weight: 700;
                        cursor: pointer;
                        text-align: center;
                        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
                        letter-spacing: 0.3px;
                    }
                    .auth-logout-option:hover {
                        background: #ef4444;
                        color: #ffffff;
                    }
                `;
                document.head.appendChild(st);
            }

            const badge = document.createElement('div');
            badge.id = 'auth-user-badge';
            badge.className = 'auth-user-menu';
            badge.innerHTML = `
                <button type="button" class="auth-user-trigger" title="Opciones de usuario">
                    <span>👤 ${nombre}</span>
                </button>
                <div class="auth-user-dropdown">
                    <button type="button" id="auth-logout-btn" class="auth-logout-option">CERRAR SESIÓN</button>
                </div>
            `;

            // Ubicar en el encabezado si existe, o arriba a la derecha si la página no tiene header
            const ventasActions = document.querySelector('header div[style*="justify-content: flex-end"]');
            const invActions = document.querySelector('header .user-info');
            const genericHeader = document.querySelector('header, .header, .top-bar, .navbar');

            if (ventasActions) {
                ventasActions.appendChild(badge);
            } else if (invActions) {
                invActions.appendChild(badge);
            } else if (genericHeader) {
                genericHeader.appendChild(badge);
            } else {
                badge.classList.add('floating-top');
                document.body.appendChild(badge);
            }

            // Soporte táctil/clic además de hover
            badge.querySelector('.auth-user-trigger').addEventListener('click', (e) => {
                e.stopPropagation();
                badge.classList.toggle('open');
            });
            document.addEventListener('click', () => badge.classList.remove('open'));
            badge.querySelector('#auth-logout-btn').addEventListener('click', () => AuthGuard.logout());
        }
    };

    window.AuthGuard = AuthGuard;

    function initGuard() {
        if (!window.firebase || !firebase.apps || !firebase.apps.length) {
            if (typeof CONFIG !== 'undefined' && CONFIG.firebase) {
                firebase.initializeApp(CONFIG.firebase);
            } else {
                setTimeout(initGuard, 50);
                return;
            }
        }

        const auth = firebase.auth();
        auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
            .catch(() => {})
            .finally(() => {
                auth.onAuthStateChanged(async (user) => {
                    if (!user) {
                        window.location.replace('login.html');
                        return;
                    }

            AuthGuard.user = user;
            const db = firebase.firestore();
            let profile = null;

            try {
                const doc = await db.collection('USUARIOS').doc(user.uid).get();
                if (doc.exists) {
                    profile = doc.data();
                } else {
                    const anyUserSnap = await db.collection('USUARIOS').limit(1).get();
                    if (anyUserSnap.empty) {
                        // Primer administrador creado directo en Firebase Console
                        const emailLower = (user.email || '').toLowerCase();
                        const username = emailLower.split('@')[0] || 'admin';
                        profile = {
                            nombre: user.displayName || username.charAt(0).toUpperCase() + username.slice(1),
                            username: username,
                            email: emailLower,
                            rol: 'admin',
                            activo: true,
                            creadoEn: firebase.firestore.FieldValue.serverTimestamp()
                        };
                        await db.collection('USUARIOS').doc(user.uid).set(profile);
                    } else {
                        // Usuario borrado de la lista autorizada
                        await auth.signOut();
                        window.location.replace('login.html?inactivo=1');
                        return;
                    }
                }
            } catch (err) {
                console.error('Error cargando perfil de usuario:', err);
                profile = {
                    nombre: (user.email || 'Usuario').split('@')[0],
                    rol: 'admin',
                    activo: true
                };
            }

            if (profile.activo === false) {
                await auth.signOut();
                window.location.replace('login.html?inactivo=1');
                return;
            }

            const role = profile.rol === 'admin' ? 'admin' : 'vendedor';
            const nombre = profile.nombre || profile.username || 'Usuario';

            let iniciales = profile.iniciales || nombre.charAt(0).toUpperCase();
            try {
                const allSnap = await db.collection('USUARIOS').get();
                if (!allSnap.empty) {
                    const allUsers = allSnap.docs.map(d => ({ uid: d.id, ...d.data() }));
                    iniciales = AuthGuard.computeUniquePrefix(user.uid, nombre, allUsers);
                }
            } catch (e) {
                // Si las reglas solo permiten leer su propio doc, usa profile.iniciales
            }

            AuthGuard.profile = profile;
            window.AuthUser = {
                uid: user.uid,
                email: user.email,
                nombre: nombre,
                username: profile.username || '',
                role: role,
                iniciales: iniciales
            };

            const page = getCurrentPage();
            if (role !== 'admin' && ADMIN_ONLY_PAGES.includes(page)) {
                window.location.replace('index.html?denegado=1');
                return;
            }

            document.documentElement.style.visibility = 'visible';
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => AuthGuard.applyRoleUI(role, nombre));
            } else {
                AuthGuard.applyRoleUI(role, nombre);
            }
                });
            });
    }

    initGuard();
})();
