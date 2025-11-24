import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import UsersSettings from './UsersSettings';
import PermissionsSettings from './PermissionsSettings';
import RolePermissionsSettings from './RolePermissionsSettings';

export default function Settings() {
  return (
    <div className="w-full h-full flex flex-col">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Configurações</h1>
        <p className="text-gray-600 mt-2">Gerencie as configurações do sistema</p>
      </div>

      {/* Main Content - Ocupa todo o espaço restante */}
      <div className="flex-1 flex flex-col min-h-0">
        <Tabs defaultValue="users" className="w-full h-full flex flex-col">
          <div className="flex-shrink-0 mb-4">
            <TabsList className="grid w-full grid-cols-1 md:grid-cols-3">
              <TabsTrigger value="users">Usuários</TabsTrigger>
              <TabsTrigger value="permissions">Permissão</TabsTrigger>
              <TabsTrigger value="role-permissions">Permissão por Perfil</TabsTrigger>
            </TabsList>
          </div>

          <div className="flex-1 flex flex-col min-h-0">
            <TabsContent value="users" className="flex-1 flex flex-col min-h-0 mt-0">
              <div className="flex-1 flex flex-col min-h-0">
                <UsersSettings />
              </div>
            </TabsContent>

            <TabsContent value="permissions" className="flex-1 flex flex-col min-h-0 mt-0">
              <div className="flex-1 flex flex-col min-h-0">
                <PermissionsSettings />
              </div>
            </TabsContent>

            <TabsContent value="role-permissions" className="flex-1 flex flex-col min-h-0 mt-0">
              <div className="flex-1 flex flex-col min-h-0">
                <RolePermissionsSettings />
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}
