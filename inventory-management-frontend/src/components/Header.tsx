import { useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
    LogoutUser,
    selectUsername,
    selectRole,
    selectIsAuthenticated,
} from '../redux/auth/AuthSlice';
import type { Role } from '../redux/auth/AuthSlice';
import type { AppDispatch } from '../redux/store';

type NavLeaf = { name: string; href: string; roles?: Role[]; planned?: boolean };
type NavGroup = { id: string; name: string; roles?: Role[]; children: NavLeaf[] };
type NavEntry = NavLeaf | NavGroup;

const isGroup = (entry: NavEntry): entry is NavGroup => 'children' in entry;

// Remove `planned: true` when the page exists. Planned items are hidden from the sidebar.
const navigation: NavEntry[] = [
    { name: 'Dashboard', href: '/' },
    {
        id: 'ingredients',
        name: 'Ingredients',
        children: [
            { name: 'Ingredients List', href: '/items' },
            { name: 'Batches', href: '/batches' },
            { name: 'Stock Adjustments', href: '/stock/adjustments', planned: true },
            { name: 'Stock Movements', href: '/stock/movements', planned: true },
        ],
    },
    {
        id: 'recipes',
        name: 'Recipes',
        children: [
            { name: 'Menu Items', href: '/recipes', planned: true },
        ],
    },
    {
        id: 'purchasing',
        name: 'Purchasing',
        children: [
            { name: 'Suppliers', href: '/suppliers' },
            { name: 'Purchase Orders', href: '/purchase-orders', planned: true },
        ],
    },
    {
        id: 'reports',
        name: 'Reports',
        children: [
            { name: 'Inventory', href: '/reports/inventory', planned: true },
            { name: 'Consumption', href: '/reports/consumption', planned: true },
            { name: 'Wastage', href: '/reports/wastage', planned: true },
        ],
    },
    {
        id: 'administration',
        name: 'Administration',
        roles: ['Owner', 'Admin'],
        children: [
            { name: 'Users', href: '/team' },
            { name: 'Settings', href: '/settings', planned: true },
        ],
    },
];

const canSee = (roles: Role[] | undefined, role: Role | null) =>
    !roles || (role !== null && roles.includes(role));

const isWithin = (pathname: string, href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

const linkBase = 'block px-4 py-3 rounded-lg transition duration-200';
const activeStyle = 'bg-[#A67B5B] font-semibold';
const idleStyle = 'hover:bg-[#504747]';

export const Header = () => {
    const dispatch = useDispatch<AppDispatch>();
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const username = useSelector(selectUsername);
    const role = useSelector(selectRole);
    const isAuthenticated = useSelector(selectIsAuthenticated);

    // Apply roles and hide planned items. Groups left without links disappear.
    const visibleEntries = navigation.flatMap((entry): NavEntry[] => {
        if (!canSee(entry.roles, role)) return [];

        if (!isGroup(entry)) return entry.planned ? [] : [entry];

        const children = entry.children.filter(
            (child) => !child.planned && canSee(child.roles, role)
        );
        return children.length > 0 ? [{ ...entry, children }] : [];
    });

    // The group that contains the page being viewed.
    const activeGroupId =
        visibleEntries.find(
            (entry): entry is NavGroup =>
                isGroup(entry) &&
                entry.children.some((child) => isWithin(pathname, child.href))
        )?.id ?? null;

    // The user's click only counts for the page they clicked on. After navigating,
    // the menu follows the route again, so no effect is needed to keep it in sync.
    const [choice, setChoice] = useState<{ groupId: string | null; path: string } | null>(null);
    const openGroupId = choice && choice.path === pathname ? choice.groupId : activeGroupId;

    function toggleGroup(id: string) {
        setChoice({ groupId: openGroupId === id ? null : id, path: pathname });
    }

    function handleLogout() {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        localStorage.removeItem('role');
        localStorage.removeItem('isAdmin');

        dispatch(LogoutUser());
        navigate('/login', { replace: true });
    }

    return (
        <aside className="w-64 min-h-screen flex flex-col bg-[#373333] text-white shrink-0">

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto px-4 mt-6">
                {isAuthenticated && (
                    <ul className="space-y-1">
                        {visibleEntries.map((entry) => {
                            if (!isGroup(entry)) {
                                return (
                                    <li key={entry.name}>
                                        <NavLink
                                            to={entry.href}
                                            end={entry.href === '/'}
                                            className={({ isActive }) =>
                                                `${linkBase} ${isActive ? activeStyle : idleStyle}`
                                            }
                                        >
                                            {entry.name}
                                        </NavLink>
                                    </li>
                                );
                            }

                            const open = openGroupId === entry.id;
                            const containsActivePage = activeGroupId === entry.id;

                            return (
                                <li key={entry.id}>
                                    <button
                                        type="button"
                                        onClick={() => toggleGroup(entry.id)}
                                        aria-expanded={open}
                                        aria-controls={`nav-${entry.id}`}
                                        className={`${linkBase} w-full flex items-center justify-between text-left ${
                                            containsActivePage
                                                ? 'bg-[#4a4141] font-semibold'
                                                : idleStyle
                                        }`}
                                    >
                                        <span>{entry.name}</span>
                                        <span
                                            aria-hidden="true"
                                            className={`text-xs transition-transform duration-200 ${
                                                open ? 'rotate-90' : ''
                                            }`}
                                        >
                                            ›
                                        </span>
                                    </button>

                                    {open && (
                                        <ul
                                            id={`nav-${entry.id}`}
                                            className="mt-1 ml-4 pl-3 border-l border-[#665c5c] space-y-1"
                                        >
                                            {entry.children.map((child) => (
                                                <li key={child.href}>
                                                    <NavLink
                                                        to={child.href}
                                                        className={({ isActive }) => `
                                                            block px-3 py-2 rounded-lg text-sm
                                                            transition duration-200
                                                            ${
                                                                isActive
                                                                    ? 'bg-[#A67B5B] font-semibold'
                                                                    : 'text-[#e0dad2] hover:bg-[#504747]'
                                                            }
                                                        `}
                                                    >
                                                        {child.name}
                                                    </NavLink>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </nav>

            {/* User information */}
            <div className="border-t border-[#665c5c] p-5 space-y-3">
                {username ? (
                    <>
                        <div className="text-sm text-center">
                            <p>HELLO, {username.toUpperCase()}</p>
                            {role && <p className="text-xs text-[#c6c0b7] mt-1">{role}</p>}
                        </div>

                        <NavLink
                            to="/account"
                            className={({ isActive }) =>
                                `block w-full rounded-lg px-4 py-2 text-sm text-center transition duration-200 ${
                                    isActive ? activeStyle : idleStyle
                                }`
                            }
                        >
                            My account
                        </NavLink>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="w-full rounded-lg border border-[#665c5c] px-4 py-2 text-sm hover:bg-[#504747] transition duration-200"
                        >
                            Log out
                        </button>
                    </>
                ) : (
                    <Link
                        to="/login"
                        className="flex items-center justify-center gap-2 hover:text-[#c6c0b7]"
                    >
                        LOGIN
                        <span aria-hidden="true">›</span>
                    </Link>
                )}
            </div>

        </aside>
    );
};