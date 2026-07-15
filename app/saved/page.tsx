"use client";
import { useEffect, useState } from "react";
import { getSession } from "@/lib/api";

export default function Saved() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const session = getSession();
    setUser(session?.user || null);
  }, []);

  if (!user) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-600">Please log in to view your saved listings.</p>
      </div>
    );
  }

  const mockSavedListings = [
    {
      id: 1,
      title: "Professional Web Development",
      seller: "John Doe",
      price: 500,
      category: "Web Development",
      rating: 4.8,
      reviews: 24,
      image: "🌐",
    },
    {
      id: 2,
      title: "UI/UX Design Services",
      seller: "Sarah Smith",
      price: 350,
      category: "Design",
      rating: 4.9,
      reviews: 18,
      image: "🎨",
    },
    {
      id: 3,
      title: "Mobile App Development",
      seller: "Mike Johnson",
      price: 800,
      category: "Mobile Development",
      rating: 4.7,
      reviews: 31,
      image: "📱",
    },
  ];

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Saved Listings</h1>
      
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {mockSavedListings.length === 0 ? (
          <div className="col-span-full p-8 text-center text-gray-500 bg-white border rounded-xl">
            <p className="text-lg">No saved listings yet</p>
            <p className="text-sm mt-2">Browse listings and save your favorites</p>
          </div>
        ) : (
          mockSavedListings.map((listing) => (
            <div key={listing.id} className="bg-white border rounded-xl overflow-hidden hover:shadow-lg transition-shadow">
              <div className="h-40 bg-gradient-to-br from-brand to-brand-dark flex items-center justify-center text-6xl">
                {listing.image}
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-lg mb-2">{listing.title}</h3>
                <p className="text-sm text-gray-600 mb-3">by {listing.seller}</p>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs bg-gray-100 px-2 py-1 rounded">{listing.category}</span>
                  <div className="flex items-center gap-1">
                    <span className="text-yellow-500">⭐</span>
                    <span className="text-sm font-medium">{listing.rating}</span>
                    <span className="text-xs text-gray-500">({listing.reviews})</span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t">
                  <span className="text-xl font-bold text-brand">${listing.price}</span>
                  <button className="text-sm text-red-600 hover:text-red-700 font-medium">
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
