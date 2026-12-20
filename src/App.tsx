import "./bootstrap.css";
import "./App.css";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import StoreOffer from "./components/store-offer/StroreOffer";
import Layout from "./components/layout/Layout";
import Main from "./components/main/Main";
import LoginPage from "./components/login-page/LoginPage";
import Contact from "./components/contact/Contact";
import Cart from "./components/cart/Cart";
import AddShoe from "./components/add-shoe/AddShoe";
import WelcomeScreen from "./components/welcome-screen/WelcomeScreen";
import { useUserSession } from "./hooks/useUserSession";

function App() {
  const accessCode = import.meta.env.VITE_ADMIN_ACCESS_CODE;

  if (!accessCode) {
    throw new Error(
      "Missing required environment variable: VITE_ADMIN_ACCESS_CODE"
    );
  }

  const {
    session,
    userStatus,
    currentUserRank,
    userLoading,
    welcomeText,
    hideWelcome,
    handleLogin,
    logout,
  } = useUserSession();

  return (
    <BrowserRouter>
      <>
        <WelcomeScreen welcomeText={welcomeText} onHide={hideWelcome} />
        <Routes>
          <Route
            path="/"
            element={
              <Layout status={userStatus} currentUserRank={currentUserRank} />
            }
          >
            <Route index element={<Main />} />
            <Route
              path="oferta"
              element={
                <StoreOffer
                  uid={session.uid}
                  currentUserRank={currentUserRank}
                />
              }
            />
            <Route
              path="dodaj"
              element={
                userLoading && session.uid ? (
                  <div role="status">Ładowanie profilu...</div>
                ) : session.uid && currentUserRank === "Administrator" ? (
                  <AddShoe />
                ) : (
                  <Navigate to="/oferta" replace />
                )
              }
            />
            <Route path="kontakt" element={<Contact />} />
            <Route
              path="koszyk"
              element={
                <Cart
                  uid={session.uid}
                  currentUserRank={currentUserRank}
                  userLoading={userLoading}
                />
              }
            />
            <Route
              path="zaloguj"
              element={
                <LoginPage
                  logout={logout}
                  accessCode={accessCode}
                  onLogin={handleLogin}
                  uid={session.uid}
                  currentEmail={session.email}
                />
              }
            />
            <Route
              path="*"
              element={
                <StoreOffer
                  uid={session.uid}
                  currentUserRank={currentUserRank}
                />
              }
            />
          </Route>
        </Routes>
      </>
    </BrowserRouter>
  );
}

export default App;
