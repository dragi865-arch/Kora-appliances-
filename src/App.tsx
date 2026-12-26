import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { StoreLayout } from './components/StoreLayout';
import { StoreProvider } from './context/StoreContext';
import { AccountPage, MyOrdersPage, WishlistPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { CustomerLoginPage, CustomerRegisterPage } from './pages/AuthPages';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { FaqPage, PolicyTextPage } from './pages/PolicyPages';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Separate Admin Interface */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />

          {/* Public Storefront & Customer Pages (No About Us / Contact Us) */}
          <Route
            path="/"
            element={
              <StoreLayout>
                <HomePage />
              </StoreLayout>
            }
          />
          <Route
            path="/shop"
            element={
              <StoreLayout>
                <ShopPage />
              </StoreLayout>
            }
          />
          <Route
            path="/offers"
            element={
              <StoreLayout>
                <ShopPage offersOnly />
              </StoreLayout>
            }
          />
          <Route
            path="/category/:categorySlug"
            element={
              <StoreLayout>
                <ShopPage />
              </StoreLayout>
            }
          />
          <Route
            path="/products/:slug"
            element={
              <StoreLayout>
                <ProductDetailPage />
              </StoreLayout>
            }
          />
          <Route
            path="/cart"
            element={
              <StoreLayout>
                <CartPage />
              </StoreLayout>
            }
          />
          <Route
            path="/checkout"
            element={
              <StoreLayout>
                <CheckoutPage />
              </StoreLayout>
            }
          />
          <Route
            path="/order-confirmation/:orderNumber"
            element={
              <StoreLayout>
                <OrderConfirmationPage />
              </StoreLayout>
            }
          />
          <Route
            path="/login"
            element={
              <StoreLayout>
                <CustomerLoginPage />
              </StoreLayout>
            }
          />
          <Route
            path="/register"
            element={
              <StoreLayout>
                <CustomerRegisterPage />
              </StoreLayout>
            }
          />
          <Route
            path="/account"
            element={
              <StoreLayout>
                <AccountPage />
              </StoreLayout>
            }
          />
          <Route
            path="/orders"
            element={
              <StoreLayout>
                <MyOrdersPage />
              </StoreLayout>
            }
          />
          <Route
            path="/wishlist"
            element={
              <StoreLayout>
                <WishlistPage />
              </StoreLayout>
            }
          />
          <Route
            path="/faq"
            element={
              <StoreLayout>
                <FaqPage />
              </StoreLayout>
            }
          />
          <Route
            path="/delivery-policy"
            element={
              <StoreLayout>
                <PolicyTextPage title="Delivery and Shipping Policy" type="delivery" />
              </StoreLayout>
            }
          />
          <Route
            path="/returns-policy"
            element={
              <StoreLayout>
                <PolicyTextPage title="Returns and Refund Policy" type="returns" />
              </StoreLayout>
            }
          />
          <Route
            path="/privacy-policy"
            element={
              <StoreLayout>
                <PolicyTextPage title="Privacy Policy" type="privacy" />
              </StoreLayout>
            }
          />
          <Route
            path="/terms"
            element={
              <StoreLayout>
                <PolicyTextPage title="Terms and Conditions" type="terms" />
              </StoreLayout>
            }
          />
          <Route
            path="*"
            element={
              <StoreLayout>
                <HomePage />
              </StoreLayout>
            }
          />
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}
