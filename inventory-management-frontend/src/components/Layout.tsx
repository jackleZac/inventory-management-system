import { Outlet } from "react-router-dom";
import { Header } from "./Header";

function Layout() {
    return (
        <div className="min-h-screen flex">
            <Header />

            <main className="flex-1 min-w-0">
                <Outlet />
            </main>
        </div>
    );
}

export default Layout;
