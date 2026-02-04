# Tool Configuration

## Built-in Tools

### Core Tools
- `calculator` - Math operations
- `web_search` - Internet search
- `datetime` - Current date/time

### Browser Tools
- `browser_navigate` - Navigate to URL
- `browser_screenshot` - Take screenshot
- `browser_click` - Click element
- `browser_type` - Type text
- `browser_extract_dom` - Extract content

### IDE Tools
- `ide_read_file` - Read file
- `ide_write_file` - Write file
- `ide_list_files` - List directory
- `ide_run_command` - Run command

### DevOps Tools
- `github_create_workflow` - Create CI/CD workflow
- `github_trigger_workflow` - Trigger workflow
- `vercel_deploy` - Deploy to Vercel
- `vercel_set_env` - Set environment variable

## Registering Tools

```typescript
const registry = new ToolRegistry();

registry.register('my_tool', {
  name: 'my_tool',
  description: 'Does something useful',
  schema: z.object({
    input: z.string(),
  }),
  execute: async (args) => {
    return { result: args.input.toUpperCase() };
  },
});
```

See [Building Custom Tools](../guides/custom-tools.md) for more details.
