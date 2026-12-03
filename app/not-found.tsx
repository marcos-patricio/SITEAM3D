import Link from 'next/link';
import { Home, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-8 text-center space-y-6">
        <div className="w-20 h-20 bg-orange-50 text-orange-600 rounded-3xl flex items-center justify-center mx-auto text-3xl font-extrabold shadow-inner">
          404
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-gray-900">
            Página não encontrada
          </h1>
          <p className="text-sm text-gray-600">
            O endereço que você tentou acessar não existe ou foi alterado.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-orange-600 text-white font-semibold hover:bg-orange-700 transition-colors shadow-sm"
          >
            <Home className="w-4 h-4" />
            Página Inicial
          </Link>
          <Link
            href="/produtos"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Ver Catálogo
          </Link>
        </div>
      </div>
    </div>
  );
}
