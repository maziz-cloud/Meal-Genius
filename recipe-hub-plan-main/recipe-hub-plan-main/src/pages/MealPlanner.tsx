import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import { format } from "date-fns";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface MealPlan {
  id: string;
  recipe_id: string;
  planned_date: string;
  meal_type: string;
  recipes: {
    title: string;
    image_url: string | null;
  };
}

interface Recipe {
  id: string;
  title: string;
}

const MealPlanner = () => {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<string>("");
  const [selectedMealType, setSelectedMealType] = useState<string>("dinner");
  const [userId, setUserId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (userId) {
      fetchMealPlans();
      fetchRecipes();
    }
  }, [userId]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      toast.error("Please sign in to use the meal planner");
      navigate("/auth");
      return;
    }
    setUserId(session.user.id);
  };

  const fetchMealPlans = async () => {
    try {
      const { data, error } = await supabase
        .from("meal_plans")
        .select("*, recipes(title, image_url)")
        .eq("user_id", userId)
        .order("planned_date", { ascending: true });

      if (error) throw error;
      setMealPlans(data || []);
    } catch (error: any) {
      toast.error("Failed to load meal plans");
    }
  };

  const fetchRecipes = async () => {
    try {
      const { data, error } = await supabase
        .from("recipes")
        .select("id, title")
        .eq("is_public", true);

      if (error) throw error;
      setRecipes(data || []);
    } catch (error: any) {
      toast.error("Failed to load recipes");
    }
  };

  const addMealPlan = async () => {
    if (!selectedRecipe || !userId) return;

    try {
      const { error } = await supabase.from("meal_plans").insert({
        user_id: userId,
        recipe_id: selectedRecipe,
        planned_date: format(selectedDate, "yyyy-MM-dd"),
        meal_type: selectedMealType,
      });

      if (error) throw error;
      
      toast.success("Meal added to planner");
      setIsDialogOpen(false);
      setSelectedRecipe("");
      fetchMealPlans();
    } catch (error: any) {
      toast.error(error.message || "Failed to add meal");
    }
  };

  const removeMealPlan = async (id: string) => {
    try {
      const { error } = await supabase.from("meal_plans").delete().eq("id", id);

      if (error) throw error;
      
      toast.success("Meal removed from planner");
      fetchMealPlans();
    } catch (error: any) {
      toast.error("Failed to remove meal");
    }
  };

  const getMealsForDate = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return mealPlans.filter((plan) => plan.planned_date === dateStr);
  };

  const selectedDateMeals = getMealsForDate(selectedDate);

  const mealTypeColors: Record<string, string> = {
    breakfast: "bg-amber-100 text-amber-800 border-amber-200",
    lunch: "bg-emerald-100 text-emerald-800 border-emerald-200",
    dinner: "bg-blue-100 text-blue-800 border-blue-200",
    snack: "bg-purple-100 text-purple-800 border-purple-200",
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Meal Planner</h1>
          <p className="text-muted-foreground">
            Plan your meals for the week ahead
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Calendar */}
          <Card>
            <CardHeader>
              <CardTitle>Select a Date</CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(date)}
                className="rounded-md border"
              />
            </CardContent>
          </Card>

          {/* Meals for Selected Date */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>
                  {format(selectedDate, "EEEE, MMMM d")}
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {selectedDateMeals.length} meal(s) planned
                </p>
              </div>
              
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-2">
                    <Plus className="w-4 h-4" />
                    Add Meal
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Meal to {format(selectedDate, "MMM d")}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        Meal Type
                      </label>
                      <Select
                        value={selectedMealType}
                        onValueChange={setSelectedMealType}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="breakfast">Breakfast</SelectItem>
                          <SelectItem value="lunch">Lunch</SelectItem>
                          <SelectItem value="dinner">Dinner</SelectItem>
                          <SelectItem value="snack">Snack</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        Recipe
                      </label>
                      <Select
                        value={selectedRecipe}
                        onValueChange={setSelectedRecipe}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a recipe" />
                        </SelectTrigger>
                        <SelectContent>
                          {recipes.map((recipe) => (
                            <SelectItem key={recipe.id} value={recipe.id}>
                              {recipe.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      onClick={addMealPlan}
                      disabled={!selectedRecipe}
                      className="w-full"
                    >
                      Add Meal
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {selectedDateMeals.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No meals planned for this day
                </p>
              ) : (
                <div className="space-y-4">
                  {selectedDateMeals.map((meal) => (
                    <div
                      key={meal.id}
                      className="flex items-center gap-3 p-3 rounded-lg border bg-card"
                    >
                      {meal.recipes.image_url && (
                        <img
                          src={meal.recipes.image_url}
                          alt={meal.recipes.title}
                          className="w-16 h-16 rounded object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <h4 className="font-medium">{meal.recipes.title}</h4>
                        <Badge
                          variant="outline"
                          className={`mt-1 ${
                            mealTypeColors[meal.meal_type] || ""
                          }`}
                        >
                          {meal.meal_type}
                        </Badge>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeMealPlan(meal.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default MealPlanner;
