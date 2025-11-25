import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Navbar from "@/components/Navbar";
import { toast } from "sonner";
import { Plus, Trash2, Download } from "lucide-react";

interface ShoppingListItem {
  id: string;
  ingredient: string;
  quantity: number | null;
  unit: string | null;
  is_checked: boolean;
}

const ShoppingList = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<ShoppingListItem[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [newIngredient, setNewIngredient] = useState("");
  const [newQuantity, setNewQuantity] = useState("");
  const [newUnit, setNewUnit] = useState("");

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (userId) {
      fetchItems();
    }
  }, [userId]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      toast.error("Please sign in to use the shopping list");
      navigate("/auth");
      return;
    }
    setUserId(session.user.id);
  };

  const fetchItems = async () => {
    try {
      const { data, error } = await supabase
        .from("shopping_list_items")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (error: any) {
      toast.error("Failed to load shopping list");
    }
  };

  const addItem = async () => {
    if (!newIngredient.trim() || !userId) return;

    try {
      const { error } = await supabase.from("shopping_list_items").insert({
        user_id: userId,
        ingredient: newIngredient,
        quantity: newQuantity ? parseFloat(newQuantity) : null,
        unit: newUnit || null,
      });

      if (error) throw error;
      
      toast.success("Item added to shopping list");
      setNewIngredient("");
      setNewQuantity("");
      setNewUnit("");
      fetchItems();
    } catch (error: any) {
      toast.error("Failed to add item");
    }
  };

  const toggleCheck = async (id: string, currentState: boolean) => {
    try {
      const { error } = await supabase
        .from("shopping_list_items")
        .update({ is_checked: !currentState })
        .eq("id", id);

      if (error) throw error;
      fetchItems();
    } catch (error: any) {
      toast.error("Failed to update item");
    }
  };

  const removeItem = async (id: string) => {
    try {
      const { error } = await supabase
        .from("shopping_list_items")
        .delete()
        .eq("id", id);

      if (error) throw error;
      
      toast.success("Item removed");
      fetchItems();
    } catch (error: any) {
      toast.error("Failed to remove item");
    }
  };

  const clearChecked = async () => {
    try {
      const checkedIds = items.filter((item) => item.is_checked).map((item) => item.id);
      
      if (checkedIds.length === 0) {
        toast.error("No checked items to clear");
        return;
      }

      const { error } = await supabase
        .from("shopping_list_items")
        .delete()
        .in("id", checkedIds);

      if (error) throw error;
      
      toast.success("Checked items cleared");
      fetchItems();
    } catch (error: any) {
      toast.error("Failed to clear items");
    }
  };

  const exportList = () => {
    const text = items
      .map((item) => {
        const qty = item.quantity && item.unit ? `${item.quantity} ${item.unit}` : "";
        const check = item.is_checked ? "✓" : "☐";
        return `${check} ${item.ingredient} ${qty}`.trim();
      })
      .join("\n");

    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `shopping-list-${new Date().toISOString().split("T")[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Shopping list exported");
  };

  const uncheckedItems = items.filter((item) => !item.is_checked);
  const checkedItems = items.filter((item) => item.is_checked);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Shopping List</h1>
          <p className="text-muted-foreground">
            Keep track of ingredients you need to buy
          </p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Add New Item</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 flex-wrap">
              <Input
                placeholder="Ingredient name"
                value={newIngredient}
                onChange={(e) => setNewIngredient(e.target.value)}
                className="flex-1 min-w-[200px]"
                onKeyPress={(e) => e.key === "Enter" && addItem()}
              />
              <Input
                placeholder="Quantity"
                type="number"
                step="0.1"
                value={newQuantity}
                onChange={(e) => setNewQuantity(e.target.value)}
                className="w-24"
              />
              <Input
                placeholder="Unit"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                className="w-24"
              />
              <Button onClick={addItem} className="gap-2">
                <Plus className="w-4 h-4" />
                Add
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3 mb-6">
          <Button variant="outline" onClick={exportList} className="gap-2">
            <Download className="w-4 h-4" />
            Export List
          </Button>
          <Button
            variant="outline"
            onClick={clearChecked}
            disabled={checkedItems.length === 0}
          >
            Clear Checked Items
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>
              Your Items ({uncheckedItems.length} remaining)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Your shopping list is empty. Add items above to get started.
              </p>
            ) : (
              <div className="space-y-2">
                {uncheckedItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                  >
                    <Checkbox
                      checked={item.is_checked}
                      onCheckedChange={() => toggleCheck(item.id, item.is_checked)}
                    />
                    <div className="flex-1">
                      <span className={item.is_checked ? "line-through text-muted-foreground" : ""}>
                        {item.ingredient}
                      </span>
                      {item.quantity && item.unit && (
                        <span className="text-sm text-muted-foreground ml-2">
                          ({item.quantity} {item.unit})
                        </span>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                ))}

                {checkedItems.length > 0 && (
                  <>
                    <div className="pt-4 mt-4 border-t">
                      <h3 className="text-sm font-medium text-muted-foreground mb-2">
                        Checked Items
                      </h3>
                    </div>
                    {checkedItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30"
                      >
                        <Checkbox
                          checked={item.is_checked}
                          onCheckedChange={() => toggleCheck(item.id, item.is_checked)}
                        />
                        <div className="flex-1">
                          <span className="line-through text-muted-foreground">
                            {item.ingredient}
                          </span>
                          {item.quantity && item.unit && (
                            <span className="text-sm text-muted-foreground ml-2">
                              ({item.quantity} {item.unit})
                            </span>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default ShoppingList;
