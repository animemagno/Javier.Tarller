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

    // Ocultar brevemente hasta verificar sesión
    document.documentElement.style.visibility = 'hidden';

    const AuthGuard = {
        user: null,
        profile: null,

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
                        '#backup-btn',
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
            const badge = document.createElement('div');
            badge.id = 'auth-user-badge';
            badge.style.cssText = [
                'position: fixed',
                'bottom: 14px',
                'right: 14px',
                'z-index: 9500',
                'display: flex',
                'align-items: center',
                'gap: 10px',
                'background: rgba(15, 23, 42, 0.92)',
                'backdrop-filter: blur(8px)',
                'border: 1px solid #334155',
                'color: #f1f5f9',
                'padding: 7px 12px',
                'border-radius: 999px',
                'font-size: 0.82rem',
                'box-shadow: 0 8px 24px rgba(0,0,0,0.45)'
            ].join(';');

            const rolLabel = role === 'admin' ? 'Admin' : 'Vendedor';
            const rolColor = role === 'admin' ? '#fb923c' : '#60a5fa';

            badge.innerHTML = `
                <span style="font-weight: 700;">👤 ${nombre}</span>
                <span style="background: rgba(255,255,255,0.08); color: ${rolColor}; padding: 2px 8px; border-radius: 999px; font-weight: 700; font-size: 0.72rem;">${rolLabel}</span>
                <button id="auth-logout-btn" title="Cerrar sesión" style="background: #ef4444; color: #fff; border: none; border-radius: 999px; padding: 4px 10px; font-size: 0.75rem; font-weight: 700; cursor: pointer;">Salir</button>
            `;
            document.body.appendChild(badge);
            document.getElementById('auth-logout-btn').addEventListener('click', () => AuthGuard.logout());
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

            AuthGuard.profile = profile;
            window.AuthUser = {
                uid: user.uid,
                email: user.email,
                nombre: nombre,
                username: profile.username || '',
                role: role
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
