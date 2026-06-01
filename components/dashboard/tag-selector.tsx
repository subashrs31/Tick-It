"use client"

import * as React from "react"
import { Check, Plus, X, Tag as TagIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"

interface TagSelectorProps {
    selectedTags: string[]
    onTagsChange: (tags: string[]) => void
    disabled?: boolean
}

// Predefined vibrant colors for tags
const TAG_COLORS = [
    "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800",
    "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800",
    "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800",
    "bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800",
    "bg-lime-100 text-lime-700 border-lime-200 dark:bg-lime-900/30 dark:text-lime-300 dark:border-lime-800",
    "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800",
    "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800",
    "bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-900/30 dark:text-teal-300 dark:border-teal-800",
    "bg-cyan-100 text-cyan-700 border-cyan-200 dark:bg-cyan-900/30 dark:text-cyan-300 dark:border-cyan-800",
    "bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-900/30 dark:text-sky-300 dark:border-sky-800",
    "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800",
    "bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800",
    "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-800",
    "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800",
    "bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-900/30 dark:text-fuchsia-300 dark:border-fuchsia-800",
    "bg-pink-100 text-pink-700 border-pink-200 dark:bg-pink-900/30 dark:text-pink-300 dark:border-pink-800",
    "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800",
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900/30 dark:text-slate-300 dark:border-slate-800",
    "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-900/30 dark:text-zinc-300 dark:border-zinc-800",
    "bg-stone-100 text-stone-700 border-stone-200 dark:bg-stone-900/30 dark:text-stone-300 dark:border-stone-800",
]

export function getTagColor(tagName: string) {
    let hash = 5381
    for (let i = 0; i < tagName.length; i++) {
        hash = (hash * 33) ^ tagName.charCodeAt(i)
    }
    const index = Math.abs(hash) % TAG_COLORS.length
    return TAG_COLORS[index]
}

export function TagSelector({ selectedTags, onTagsChange, disabled }: TagSelectorProps) {
    const [open, setOpen] = React.useState(false)
    const [inputValue, setInputValue] = React.useState("")

    const handleAddTag = (tagName: string) => {
        const trimmed = tagName.trim()
        if (trimmed && !selectedTags.includes(trimmed)) {
            onTagsChange([...selectedTags, trimmed])
        }
        setInputValue("")
    }

    const handleRemoveTag = (tagName: string) => {
        onTagsChange(selectedTags.filter((t) => t !== tagName))
    }

    return (
        <div className="flex flex-wrap gap-2 items-center min-h-[40px]">
            {selectedTags.map((tag) => (
                <Badge
                    key={tag}
                    variant="outline"
                    className={cn(
                        "pl-2 pr-1 py-1 gap-1 border font-medium transition-all group",
                        getTagColor(tag)
                    )}
                >
                    {tag}
                    {!disabled && (
                        <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            className="hover:bg-black/10 dark:hover:bg-white/10 rounded-full p-0.5"
                        >
                            <X size={12} />
                        </button>
                    )}
                </Badge>
            ))}

            {!disabled && (
                <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 border-dashed border-2 px-3 text-xs text-gray-400 hover:text-primary hover:border-primary/50"
                        >
                            <Plus size={14} className="mr-1.5" />
                            Add Tag
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[200px] p-0" align="start">
                        <Command>
                            <CommandInput
                                placeholder="Search or create tag..."
                                value={inputValue}
                                onValueChange={setInputValue}
                            />
                            <CommandList>
                                <CommandEmpty className="p-2">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="w-full justify-start text-xs h-8"
                                        onClick={() => handleAddTag(inputValue)}
                                    >
                                        <Plus size={12} className="mr-2" />
                                        Create "{inputValue}"
                                    </Button>
                                </CommandEmpty>
                                <CommandGroup>
                                    {/* In a real app, we might suggest common tags here */}
                                    {inputValue && !selectedTags.includes(inputValue) && (
                                        <CommandItem
                                            value={inputValue}
                                            onSelect={() => handleAddTag(inputValue)}
                                            className="text-xs"
                                        >
                                            <Plus size={12} className="mr-2" />
                                            Create "{inputValue}"
                                        </CommandItem>
                                    )}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>
            )}

            {selectedTags.length === 0 && disabled && (
                <span className="text-sm text-gray-400 italic">No tags</span>
            )}
        </div>
    )
}
