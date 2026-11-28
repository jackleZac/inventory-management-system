import { NavLink, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectUsername, selectIsAuthenticated } from '../redux/auth/AuthSlice';

const navigation = [
    { name: 'Orders', href: '/' },
    { name: 'Inventory', href: '/inventory' },
    { name: 'Items', href: '/items' },
    { name: 'Batches', href: '/batches' },
    { name: 'Suppliers', href: '/suppliers' }
];

export const Header = () => {
    const username = useSelector(selectUsername);
    const isAuthenticated = useSelector(selectIsAuthenticated);

    return (
        <aside className="w-64 min-h-screen flex flex-col bg-[#373333] text-white shrink-0">

            {/* Navigation */}
            <nav className="flex-1 px-4 mt-6">
                {isAuthenticated && (
                    <ul className="space-y-2">
                        {navigation.map((item) => (
                            <li key={item.name}>
                                <NavLink
                                    to={item.href}
                                    end={item.href === '/'}
                                    className={({ isActive }) => `
                                        block px-4 py-3 rounded-lg
                                        transition duration-200
                                        ${
                                            isActive
                                                ? 'bg-[#A67B5B] font-semibold'
                                                : 'hover:bg-[#504747]'
                                        }
                                    `}
                                >
                                    {item.name}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                )}
            </nav>

            {/* User information */}
            <div className="border-t border-[#665c5c] p-5">
                {username ? (
                    <p className="text-sm text-center">
                        HELLO, {username.toUpperCase()}
                    </p>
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
