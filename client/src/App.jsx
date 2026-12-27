import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { CompareProvider } from './context/CompareContext.jsx';
import { MainLayout } from './components/layout/MainLayout.jsx';
import { ProtectedRoute } from './components/common/ProtectedRoute.jsx';

import { HomePage } from './pages/home/HomePage.jsx';
import { DiscoverPage } from './pages/discover/DiscoverPage.jsx';
import { CategoriesPage } from './pages/category/CategoriesPage.jsx';
import { CategoryDetailPage } from './pages/category/CategoryDetailPage.jsx';
import { AppDetailPage } from './pages/app/AppDetailPage.jsx';
import { CollectionsPage } from './pages/collections/CollectionsPage.jsx';
import { CollectionDetailPage } from './pages/collections/CollectionDetailPage.jsx';
import { ComparePage } from './pages/compare/ComparePage.jsx';
import { LoginPage } from './pages/auth/LoginPage.jsx';
import { RegisterPage } from './pages/auth/RegisterPage.jsx';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage.jsx';
import { SavedAppsPage } from './pages/profile/SavedAppsPage.jsx';
import { ProfilePage } from './pages/profile/ProfilePage.jsx';
import { SubmitAppPage } from './pages/submit/SubmitAppPage.jsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.jsx';
import { EditorialInfoPage } from './pages/static/EditorialInfoPage.jsx';
import { RustPage } from './pages/rust/RustPage.jsx';
import { InterestingPage } from './pages/interesting/InterestingPage.jsx';

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <CompareProvider>
            <BrowserRouter>
              <MainLayout>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/discover" element={<DiscoverPage />} />
                  <Route path="/search" element={<DiscoverPage title="Search Results" />} />
                  <Route
                    path="/open-source"
                    element={
                      <DiscoverPage
                        title="Open-Source Software"
                        subtitle="Applications with verified open-source licenses and inspectable repositories."
                        preset={{ openSource: 'true', licenseVerified: 'true', sort: 'popular' }}
                      />
                    }
                  />
                  <Route path="/interesting" element={<InterestingPage />} />
                  <Route path="/rust" element={<RustPage />} />
                  <Route
                    path="/trending"
                    element={
                      <DiscoverPage
                        title="Trending Applications"
                        subtitle="Ranked by genuine community upvotes, bookmarks, and editorial interest."
                        preset={{ sort: 'popular' }}
                      />
                    }
                  />
                  <Route
                    path="/hidden-gems"
                    element={
                      <DiscoverPage
                        title="Hidden Gems"
                        subtitle="Underrated software selected by editorial judgment—not just popularity."
                        preset={{ hiddenGem: true, sort: 'newest' }}
                      />
                    }
                  />

                  <Route path="/categories" element={<CategoriesPage />} />
                  <Route path="/category/:slug" element={<CategoryDetailPage />} />
                  <Route path="/app/:slug" element={<AppDetailPage />} />
                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/collections" element={<CollectionsPage />} />
                  <Route path="/collection/:slug" element={<CollectionDetailPage />} />

                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/profile/:username" element={<ProfilePage />} />

                  <Route
                    path="/saved"
                    element={
                      <ProtectedRoute>
                        <SavedAppsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/submit"
                    element={
                      <ProtectedRoute>
                        <SubmitAppPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute roles={['admin', 'moderator']}>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="/about" element={<EditorialInfoPage title="About & Editorial Guidelines" section="about" />} />
                  <Route path="/privacy" element={<EditorialInfoPage title="Privacy Policy" section="privacy" />} />
                  <Route path="/terms" element={<EditorialInfoPage title="Terms of Use" section="terms" />} />
                  <Route path="*" element={<DiscoverPage title="Explore OpenShelf" />} />
                </Routes>
              </MainLayout>
            </BrowserRouter>
          </CompareProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
