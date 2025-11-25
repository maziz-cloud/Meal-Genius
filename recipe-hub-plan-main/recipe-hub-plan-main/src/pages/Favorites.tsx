import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import RecipeCard from "@/components/RecipeCard";
import Navbar from "@/components/Navbar";
import { toast } from "sonner";

interface Recipe {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  prep_time_minutes: number | null;
  cook_time_minutes: number | null;
  servings: number;
  cuisine_type: string | null;
  dietary_tags: string[] | null;
}

const Favorites = () => {
  const navigate = useNavigate();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (userId) {
      fetchFavorites();
    }
  }, [userId]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      toast.error("Please sign in to view your favorites");
      navigate("/auth");
      return;
    }
    setUserId(session.user.id);
  };

  const fetchFavorites = async () => {
    try {
      const { data, error } = await supabase
        .from("favorites")
        .select(`
          recipe_id,
          recipes (
            id,
            title,
            description,
            image_url,
            prep_time_minutes,
            cook_time_minutes,
            servings,
            cuisine_type,
            dietary_tags
          )
        `)
        .eq("user_id", userId);

      if (error) throw error;

      const favoriteRecipes = data
        .map((fav: any) => fav.recipes)
        .filter((recipe: any) => recipe !== null);

      setRecipes(favoriteRecipes);
    } catch (error: any) {
      toast.error("Failed to load favorites");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">My Favorites</h1>
          <p className="text-muted-foreground">
            Recipes you've saved for later
          </p>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading your favorites...</p>
          </div>
        ) : recipes.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">
              You haven't saved any favorite recipes yet
            </p>
            <button
              onClick={() => navigate("/")}
              className="text-primary hover:underline"
            >
              Browse recipes to get started
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {recipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                id={recipe.id}
                title={recipe.title}
                description={recipe.description || ""}
                imageUrl={recipe.image_url || "/placeholder.svg"}
                prepTime={recipe.prep_time_minutes || 0}
                cookTime={recipe.cook_time_minutes || 0}
                servings={recipe.servings}
                cuisineType={recipe.cuisine_type || undefined}
                dietaryTags={recipe.dietary_tags || undefined}
                isFavorited={true}
                userId={userId || undefined}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Favorites;
